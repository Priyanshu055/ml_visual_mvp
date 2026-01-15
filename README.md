# ML Visual MVP

A visual machine learning pipeline builder built with React and TensorFlow.js. Create, configure, and execute ML pipelines through an intuitive drag-and-drop interface without writing code.

## Features

- **Visual Pipeline Editor**: Build ML pipelines by adding and configuring nodes in a linear sequence
- **Multiple Node Types**:
  - **DataSource**: Load datasets (CSV/JSON) or use built-in Iris dataset
  - **TrainTestSplit**: Split data into training and testing sets
  - **StandardScaler**: Normalize features using standardization
  - **Model**: Train neural networks using TensorFlow.js
  - **Evaluate**: Evaluate model performance on test data
- **Dataset Upload**: Upload your own CSV or JSON datasets
- **Real-time Logging**: Monitor pipeline execution with detailed logs
- **Node Configuration**: Edit parameters for each node through an inspector panel
- **Theme Support**: Light, dark, and system theme modes
- **Tutorial Mode**: Load a sample pipeline to get started quickly

## Technologies

- **React 18.2.0**: UI framework
- **TensorFlow.js 4.11.0**: Machine learning library for browser-based model training
- **React Scripts 5.0.1**: Build tooling

## Installation

1. Clone or navigate to the project directory:
```bash
cd ml-visual-mvp
```

2. Install dependencies:
```bash
npm install
```

## Usage

### Starting the Development Server

```bash
npm start
```

The application will open in your browser at `http://localhost:3000`.

### Building for Production

```bash
npm run build
```

### Building a Pipeline

1. **Add Nodes**: Click the buttons in the left palette to add nodes to your pipeline
2. **Configure Nodes**: Click on a node to select it, then edit its parameters in the right inspector panel
3. **Reorder Nodes**: Use the ↑ and ↓ buttons to reorder nodes in the pipeline
4. **Remove Nodes**: Click the ✕ button to remove a node
5. **Upload Dataset**: Use the file uploader to load your own CSV or JSON dataset
6. **Run Pipeline**: Click "Run Pipeline" to execute the entire pipeline sequence

### Sample Pipeline

A typical pipeline might look like:
1. **DataSource** → Load your dataset
2. **TrainTestSplit** → Split into train/test (e.g., 80/20)
3. **StandardScaler** → Normalize features
4. **Model** → Train a neural network (configure epochs, batch size, learning rate)
5. **Evaluate** → Get accuracy and loss metrics

### Loading the Tutorial

Click "Load sample tutorial" to load a pre-configured pipeline using the Iris dataset.

## Project Structure

```
ml-visual-mvp/
├── public/
│   └── index.html          # HTML template
├── src/
│   ├── App.js              # Main application component
│   ├── PipelineEditor.js   # Pipeline visualization and editing
│   ├── executor.js         # Pipeline execution engine
│   ├── index.js            # React entry point
│   ├── data/
│   │   └── iris_small.json # Sample Iris dataset
│   └── tutorial/
│       └── tutorial_iris.json # Tutorial pipeline configuration
├── package.json            # Dependencies and scripts
└── README.md              # This file
```

## Node Types and Parameters

### DataSource
- **name**: Name of the dataset (default: "Iris (built-in)")

### TrainTestSplit
- **testSize**: Proportion of data for testing (default: 0.2)
- **randomSeed**: Random seed for reproducibility (default: 42)

### StandardScaler
- No parameters (automatically scales features)

### Model
- **epochs**: Number of training epochs (default: 100)
- **batchSize**: Batch size for training (default: 8)
- **learningRate**: Learning rate for optimizer (default: 0.01)

### Evaluate
- No parameters (evaluates on test set)

## Dataset Format

### JSON Format
Array of objects where each object represents a row:
```json
[
  {
    "feature1": "value1",
    "feature2": "value2",
    "label": "class1"
  }
]
```

### CSV Format
First row should contain column headers, subsequent rows contain data:
```csv
feature1,feature2,label
value1,value2,class1
value3,value4,class2
```

**Note**: The last column is assumed to be the label/target variable.

## Output

After running a pipeline, you'll see:
- Training progress logs (epoch-by-epoch)
- Final evaluation metrics (loss and accuracy)
- Preprocessed datasets (X_train, y_train, X_test, y_test) with sample rows

## Browser Compatibility

- Chrome (latest)
- Firefox (latest)
- Safari (latest)

## Future Improvements

- [ ] Test pipeline execution to ensure datasets are returned correctly
- [ ] Add more node types (e.g., different models, feature engineering)
- [ ] Support for non-linear pipeline graphs
- [ ] Export/import pipeline configurations
- [ ] Visualization of model predictions
- [ ] Support for regression tasks

## License

This project is private and not licensed for public use.

