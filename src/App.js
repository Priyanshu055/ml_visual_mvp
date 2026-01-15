import React, { useState, useEffect } from "react";
import PipelineEditor from "./PipelineEditor";
import executor from "./executor";
import sampleIris from "./data/iris_small.json";
import tutorialJson from "./tutorial/tutorial_iris.json";

export default function App() {
    const [nodes, setNodes] = useState([]);
    const [logs, setLogs] = useState([]);
    const [dataset, setDataset] = useState(sampleIris);
    const [uploadedDataset, setUploadedDataset] = useState(null);
    const [selectedNode, setSelectedNode] = useState(null);
    const [theme, setTheme] = useState('light'); // 'light', 'dark', 'system'
    const [systemTheme, setSystemTheme] = useState('light');

    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        setSystemTheme(mediaQuery.matches ? 'dark' : 'light');
        const handler = (e) => setSystemTheme(e.matches ? 'dark' : 'light');
        mediaQuery.addListener(handler);
        return () => mediaQuery.removeListener(handler);
    }, []);

    const currentTheme = theme === 'system' ? systemTheme : theme;

    const themeStyles = {
        light: {
            background: '#fff',
            color: '#000',
            border: '#ddd',
            buttonBg: '#28a',
            buttonColor: '#fff',
            inputBg: '#fff',
            inputColor: '#000',
            logBg: '#fafafa',
            logColor: '#000'
        },
        dark: {
            background: '#333',
            color: '#fff',
            border: '#555',
            buttonBg: '#28a',
            buttonColor: '#fff',
            inputBg: '#444',
            inputColor: '#fff',
            logBg: '#222',
            logColor: '#fff'
        }
    };

    const styles = themeStyles[currentTheme];

    function addNode(type) {
        const id = `${type}_${Date.now()}`;
        const defaultParams = {
            DataSource: { name: uploadedDataset || "Iris (built-in)" },
            TrainTestSplit: { testSize: 0.3, randomSeed: 42 },
            StandardScaler: {},
            Model: { epochs: 100, batchSize: 8, learningRate: 0.01 },
            Evaluate: {}
        }[type] || {};
        setNodes((s) => [...s, { id, type, params: defaultParams }]);
    }

    async function runPipeline() {
        setLogs([]);
        log("Starting pipeline...");
        try {
            const result = await executor.runLinearPipeline({
                nodes,
                dataset
            }, (message) => log(message));
            log("Pipeline finished.");
            if (result && result.metrics) {
                log(`Result metrics: ${JSON.stringify(result.metrics)}`);
            }
            if (result && result.datasets) {
                log(`Preprocessed datasets returned: X_train (${result.datasets.X_train.length} rows), y_train (${result.datasets.y_train.length} rows), X_test (${result.datasets.X_test.length} rows), y_test (${result.datasets.y_test.length} rows)`);
                log(`X_train sample: ${JSON.stringify(result.datasets.X_train.slice(0, 5))}`);
                log(`y_train sample: ${JSON.stringify(result.datasets.y_train.slice(0, 5))}`);
                log(`X_test sample: ${JSON.stringify(result.datasets.X_test.slice(0, 5))}`);
                log(`y_test sample: ${JSON.stringify(result.datasets.y_test.slice(0, 5))}`);
            }
        } catch (e) {
            log(`Error: ${e.message}`);
            console.error(e);
        }
    }

    function log(msg) {
        setLogs((l) => [...l, `${new Date().toLocaleTimeString()}: ${msg}`]);
    }

    function loadTutorial() {
        // tutorial contains an initial pipeline
        const pipeline = tutorialJson.pipeline;
        setNodes(pipeline);
        log("Loaded tutorial: " + tutorialJson.title);
    }

    function handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                let data;
                if (file.name.endsWith('.csv')) {
                    data = parseCSV(e.target.result);
                } else if (file.name.endsWith('.json')) {
                    data = JSON.parse(e.target.result);
                } else {
                    throw new Error("Unsupported file type");
                }
                setDataset(data);
                setUploadedDataset(file.name);
                // Update DataSource node params to reflect the uploaded file
                setNodes((ns) => ns.map(n => n.type === 'DataSource' ? { ...n, params: { name: file.name } } : n));
                log(`Uploaded dataset: ${file.name} with ${data.length} rows`);
            } catch (err) {
                log(`Error loading file: ${err.message}`);
            }
        };
        reader.readAsText(file);
    }

    function parseCSV(csvText) {
        const lines = csvText.trim().split('\n');
        const headers = lines[0].split(',');
        const data = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            const row = {};
            headers.forEach((h, idx) => {
                row[h.trim()] = values[idx].trim();
            });
            data.push(row);
        }
        return data;
    }

    return (
        <div style={{ display: "flex", height: "100vh", fontFamily: "sans-serif", background: styles.background, color: styles.color }}>
            <div style={{ width: 220, borderRight: `1px solid ${styles.border}`, padding: 12, background: styles.background, color: styles.color }}>
                <h3>Palette</h3>
                <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12 }}>Theme:</label><br />
                    <select value={theme} onChange={(e) => setTheme(e.target.value)} style={{ width: "100%", padding: 6, fontSize: 13, background: styles.inputBg, color: styles.inputColor, border: `1px solid ${styles.border}` }}>
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                        <option value="system">System</option>
                    </select>
                </div>
                <button style={{ width: "100%", marginBottom: 8, background: styles.buttonBg, color: styles.buttonColor }} onClick={() => addNode("DataSource")}>Add DataSource</button>
                <button style={{ width: "100%", marginBottom: 8, background: styles.buttonBg, color: styles.buttonColor }} onClick={() => addNode("TrainTestSplit")}>Add TrainTestSplit</button>
                <button style={{ width: "100%", marginBottom: 8, background: styles.buttonBg, color: styles.buttonColor }} onClick={() => addNode("StandardScaler")}>Add StandardScaler</button>
                <button style={{ width: "100%", marginBottom: 8, background: styles.buttonBg, color: styles.buttonColor }} onClick={() => addNode("Model")}>Add Model (TF.js)</button>
                <button style={{ width: "100%", marginBottom: 8, background: styles.buttonBg, color: styles.buttonColor }} onClick={() => addNode("Evaluate")}>Add Evaluate</button>
                <hr />
                <button style={{ width: "100%", marginBottom: 8, background: styles.buttonBg, color: styles.buttonColor }} onClick={loadTutorial}>Load sample tutorial</button>
                <p style={{ fontSize: 12 }}>Upload Dataset:</p>
                <input type="file" accept=".csv,.json" onChange={handleFileUpload} style={{ width: "100%", marginBottom: 8, background: styles.inputBg, color: styles.inputColor, border: `1px solid ${styles.border}` }} />
                <p style={{ fontSize: 12 }}>Current Dataset:</p>
                <div style={{ fontSize: 12 }}>{dataset.length} rows ({uploadedDataset || "Iris subset"})</div>
                <hr />
                <button style={{ width: "100%", background: styles.buttonBg, color: styles.buttonColor, padding: 8 }} onClick={runPipeline}>Run Pipeline</button>
            </div>

            <PipelineEditor
                nodes={nodes}
                setNodes={setNodes}
                setSelectedNode={setSelectedNode}
                selectedNode={selectedNode}
                theme={currentTheme}
            />

            <div style={{ width: 320, borderLeft: `1px solid ${styles.border}`, padding: 12, display: "flex", flexDirection: "column", background: styles.background, color: styles.color }}>
                <h3>Inspector</h3>
                {selectedNode ? (
                    <NodeInspector node={selectedNode} update={(newNode) => {
                        setNodes((ns) => ns.map(n => n.id === newNode.id ? newNode : n));
                        setSelectedNode(newNode);
                    }} theme={currentTheme} />
                ) : (
                    <div style={{ fontSize: 13, color: "#666" }}>Select a node to edit params</div>
                )}
                <hr />
                <h3>Logs</h3>
                <div style={{ overflowY: "auto", flex: 1, background: styles.logBg, color: styles.logColor, padding: 8, borderRadius: 4 }}>
                    {logs.length === 0 && <div style={{ color: "#999" }}>No logs yet</div>}
                    {logs.map((l, i) => <div key={i} style={{ fontSize: 12 }}>{l}</div>)}
                </div>
            </div>
        </div>
    );
}

function NodeInspector({ node, update, theme }) {
    const [local, setLocal] = useState(node);

    React.useEffect(() => setLocal(node), [node]);

    if (!local) return null;

    const themeStyles = {
        light: { inputBg: '#fff', inputColor: '#000', border: '#ddd' },
        dark: { inputBg: '#444', inputColor: '#fff', border: '#555' }
    };
    const styles = themeStyles[theme] || themeStyles.light;

    function setParam(k, v) {
        const n = { ...local, params: { ...local.params, [k]: v } };
        setLocal(n);
    }

    return (
        <div>
            <div><strong>{local.type}</strong></div>
            <div style={{ fontSize: 13, marginTop: 8 }}>
                {Object.keys(local.params || {}).length === 0 && <div style={{ color: "#666" }}>No params</div>}
                {Object.keys(local.params || {}).map((k) => (
                    <div key={k} style={{ marginBottom: 8 }}>
                        <label style={{ fontSize: 12 }}>{k}</label><br />
                        <input
                            value={local.params[k]}
                            onChange={(e) => setParam(k, e.target.value)}
                            style={{ width: "100%", padding: 6, fontSize: 13, background: styles.inputBg, color: styles.inputColor, border: `1px solid ${styles.border}` }}
                        />
                    </div>
                ))}
            </div>
            <div style={{ marginTop: 8 }}>
                <button onClick={() => update(local)} style={{ marginRight: 8 }}>Save</button>
            </div>
        </div>
    );
}
