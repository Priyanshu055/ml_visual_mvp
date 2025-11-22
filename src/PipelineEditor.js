import React from "react";

export default function PipelineEditor({ nodes, setNodes, setSelectedNode, theme }) {
    const themeStyles = {
        light: { background: "#fff", border: "#eee", color: "#000" },
        dark: { background: "#333", border: "#555", color: "#fff" }
    };
    const styles = themeStyles[theme] || themeStyles.light;

    function removeNode(id) {
        setNodes((s) => s.filter(n => n.id !== id));
    }

    function moveUp(index) {
        if (index === 0) return;
        setNodes((s) => {
            const arr = [...s];
            [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
            return arr;
        });
    }

    function moveDown(index) {
        if (index === nodes.length - 1) return;
        setNodes((s) => {
            const arr = [...s];
            [arr[index + 1], arr[index]] = [arr[index], arr[index + 1]];
            return arr;
        });
    }

    return (
        <div style={{ flex: 1, padding: 12 }}>
            <h2>Pipeline</h2>
            <div style={{ background: "#fff", minHeight: 100, padding: 8, borderRadius: 6, boxShadow: "0 0 0 1px #eee inset" }}>
                {nodes.length === 0 && <div style={{ color: "#999" }}>Add nodes from the palette</div>}
                {nodes.map((n, i) => (
                    <div key={n.id} onClick={() => setSelectedNode(n)} style={{ display: "flex", alignItems: "center", padding: 8, borderBottom: "1px dashed #eee", cursor: "pointer" }}>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: "bold" }}>{i + 1}. {n.type}</div>
                            <div style={{ fontSize: 12, color: "#666" }}>{JSON.stringify(n.params)}</div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={(e) => { e.stopPropagation(); moveUp(i) }}>↑</button>
                            <button onClick={(e) => { e.stopPropagation(); moveDown(i) }}>↓</button>
                            <button onClick={(e) => { e.stopPropagation(); removeNode(n.id) }} style={{ color: "red" }}>✕</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
