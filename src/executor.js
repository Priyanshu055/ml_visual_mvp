import * as tf from "@tensorflow/tfjs";

// Executor supports a linear ordered pipeline (array of nodes).
// Nodes types: DataSource, TrainTestSplit, StandardScaler, Model, Evaluate

async function runLinearPipeline({ nodes, dataset }, logger = (m) => { }) {
    logger("Executor: received " + nodes.length + " nodes");
    // state holds intermediate results
    let state = { dataset }; // dataset: array of objects

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        logger(`Running node ${i + 1}/${nodes.length}: ${node.type}`);
        if (node.type === "DataSource") {
            // already have dataset; optionally choose a different dataset name
            state.data = state.dataset;
            logger(`DataSource loaded ${state.data.length} rows`);
            if (state.data.length > 0) {
                const keys = Object.keys(state.data[0]);
                logger(`Dataset columns: ${keys.join(', ')}`);
                logger(`First row sample: ${JSON.stringify(state.data[0])}`);
            }
        } else if (node.type === "TrainTestSplit") {
            if (!state.data) {
                throw new Error("TrainTestSplit requires a DataSource node before it to load the dataset.");
            }
            const testSize = parseFloat(node.params.testSize) || 0.2;
            const seed = parseInt(node.params.randomSeed) || 42;
            const { train, test } = trainTestSplit(state.data, testSize, seed);
            state.train = train;
            state.test = test;
            logger(`Split -> train: ${train.length}, test: ${test.length}`);
        } else if (node.type === "StandardScaler") {
            // compute mean and std on train features and transform train & test
            const keys = Object.keys(state.train[0]);
            const featureNames = keys.slice(0, -1);
            const labelKey = keys[keys.length - 1];
            const { scaledTrain, scaledTest } = standardScale(state.train, state.test, featureNames, labelKey);
            state.X_train = scaledTrain.X;
            state.y_train = scaledTrain.y;
            state.X_test = scaledTest.X;
            state.y_test = scaledTest.y;
            logger("StandardScaler applied");
        } else if (node.type === "Model") {
            // Build TF.js model and train
            const epochs = parseInt(node.params.epochs) || 50;
            const batchSize = parseInt(node.params.batchSize) || 16;
            const lr = parseFloat(node.params.learningRate) || 0.1;

            // prepare tensors
            const Xtrain = tf.tensor2d(state.X_train);
            const ytrain = tf.tensor2d(state.y_train);

            const numFeatures = state.X_train[0].length;
            const numClasses = state.y_train[0].length;

            const model = tf.sequential();
            model.add(tf.layers.dense({ units: 8, activation: "relu", inputShape: [numFeatures], kernelRegularizer: tf.regularizers.l2({ l2: 0.01 }) }));
            model.add(tf.layers.dropout({ rate: 0.2 }));
            model.add(tf.layers.dense({ units: numClasses, activation: "softmax" }));

            model.compile({
                optimizer: tf.train.adam(lr),
                loss: "categoricalCrossentropy",
                metrics: ["accuracy"]
            });

            logger(`Training model: epochs=${epochs}, batchSize=${batchSize}, lr=${lr}`);
            await model.fit(Xtrain, ytrain, {
                epochs,
                batchSize,
                shuffle: true,
                validationSplit: 0.2,
                callbacks: {
                    onEpochEnd: async (epoch, logs) => {
                        logger(`Epoch ${epoch + 1}/${epochs} loss=${logs.loss.toFixed(4)} acc=${(logs.acc || logs.acc).toFixed(4)} val_loss=${logs.val_loss.toFixed(4)} val_acc=${(logs.val_acc || logs.val_acc).toFixed(4)}`);
                    }
                }
            });

            state.model = model;
            // free tensors we created (Xtrain, ytrain)
            Xtrain.dispose();
            ytrain.dispose();
            logger("Model training complete");
        } else if (node.type === "Evaluate") {
            // Evaluate on test set
            const Xtest = tf.tensor2d(state.X_test);
            const ytest = tf.tensor2d(state.y_test);

            const evalRes = await state.model.evaluate(Xtest, ytest, { batchSize: 32 });
            // evalRes is tensor(s). For our compile, metrics: [loss, acc]
            const loss = (await evalRes[0].data())[0];
            const acc = (await evalRes[1].data())[0];
            logger(`Evaluate -> loss=${loss.toFixed(4)} acc=${(acc * 100).toFixed(2)}%`);

            // return metrics and datasets in final result
            Xtest.dispose();
            ytest.dispose();
            return { metrics: { loss, accuracy: acc }, datasets: { X_train: state.X_train, y_train: state.y_train, X_test: state.X_test, y_test: state.y_test } };
        } else {
            logger(`Unknown node type: ${node.type}`);
        }
    }
    return { metrics: null };
}

// Helpers

function shuffleArray(arr, seed) {
    // simple seeded shuffle (Fisher-Yates) using mulberry32 PRNG
    let rnd = mulberry32(seed || Date.now());
    let a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function trainTestSplit(data, testSize = 0.2, seed = 42) {
    const shuffled = shuffleArray(data, seed);
    const testCount = Math.max(1, Math.floor(shuffled.length * testSize));
    const test = shuffled.slice(0, testCount);
    const train = shuffled.slice(testCount);
    return { train, test };
}

function standardScale(trainRows, testRows, featureNames, labelKey) {
    const Xtrain = trainRows.map(r => featureNames.map(f => parseFloat(r[f])));
    const Xtest = testRows.map(r => featureNames.map(f => parseFloat(r[f])));

    // Get unique labels from train set and create mapping
    const uniqueLabels = [...new Set(trainRows.map(r => r[labelKey]))];
    const labelToIndex = {};
    uniqueLabels.forEach((label, idx) => {
        labelToIndex[label] = idx;
    });
    const numClasses = uniqueLabels.length;

    const ytrain = trainRows.map(r => {
        const onehot = new Array(numClasses).fill(0);
        onehot[labelToIndex[r[labelKey]]] = 1;
        return onehot;
    });
    const ytest = testRows.map(r => {
        const onehot = new Array(numClasses).fill(0);
        const idx = labelToIndex[r[labelKey]];
        if (idx !== undefined) {
            onehot[idx] = 1;
        } // If test has unknown label, it will be all 0, but assume same labels
        return onehot;
    });

    // compute mean & std
    const means = [];
    const stds = [];
    for (let j = 0; j < featureNames.length; j++) {
        const column = Xtrain.map(row => row[j]);
        const mean = column.reduce((a, b) => a + b, 0) / column.length;
        const variance = column.reduce((a, b) => a + (b - mean) * (b - mean), 0) / column.length;
        const std = Math.sqrt(variance) || 1.0;
        means.push(mean);
        stds.push(std);
    }

    const scaledTrain = Xtrain.map(row => row.map((v, j) => (v - means[j]) / stds[j]));
    const scaledTest = Xtest.map(row => row.map((v, j) => (v - means[j]) / stds[j]));

    return {
        scaledTrain: { X: scaledTrain, y: ytrain },
        scaledTest: { X: scaledTest, y: ytest }
    };
}

function speciesToLabel(species) {
    // iris species: setosa, versicolor, virginica -> map to 0,1,2
    if (species === "setosa") return 0;
    if (species === "versicolor") return 1;
    return 2;
}

// simple seeded PRNG
function mulberry32(a) {
    return function () {
        var t = a += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

export default { runLinearPipeline };
