import { useState, useCallback, useRef, useEffect } from "react";
import "./App.css";

// ── Available input fields ──────────────────────────────────────────
const FIELDS = [
  { id: "name", label: "Name", type: "text" },
  { id: "age", label: "Age", type: "number" },
];

// ── Transforms per field type ────────────────────────────────────────
const TEXT_TRANSFORMS = [
  { id: "none", label: "As entered" },
  { id: "upper", label: "UPPERCASE" },
  { id: "lower", label: "lowercase" },
  { id: "capitalize", label: "Capitalize" },
];

const NUMBER_TRANSFORMS = [
  { id: "none", label: "As entered" },
  { id: "bold", label: "Bold" },
  { id: "color_blue", label: "Blue" },
  { id: "color_green", label: "Green" },
  { id: "color_red", label: "Red" },
  { id: "highlight", label: "Highlighted" },
  { id: "large", label: "Large" },
];

const ALL_TRANSFORMS = [...TEXT_TRANSFORMS, ...NUMBER_TRANSFORMS];

function getTransformsForField(fieldId) {
  const field = FIELDS.find((f) => f.id === fieldId);
  return field?.type === "number" ? NUMBER_TRANSFORMS : TEXT_TRANSFORMS;
}

function applyTransform(value, transformId) {
  if (!value) return "";
  switch (transformId) {
    case "upper":
      return value.toUpperCase();
    case "lower":
      return value.toLowerCase();
    case "capitalize":
      return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    default:
      return value;
  }
}

function getTransformStyle(transformId) {
  switch (transformId) {
    case "bold":
      return { fontWeight: 800 };
    case "color_blue":
      return { color: "#3b82f6" };
    case "color_green":
      return { color: "#16a34a" };
    case "color_red":
      return { color: "#ef4444" };
    case "highlight":
      return { background: "#fef08a", padding: "0 6px", borderRadius: 4 };
    case "large":
      return { fontSize: "1.4em" };
    default:
      return {};
  }
}

// ── Condition operators for visibility rules ────────────────────────
const CONDITIONS = [
  { id: "not_empty", label: "is filled in" },
  { id: "empty", label: "is empty" },
  { id: "equals", label: "equals", needsValue: true },
  { id: "gt", label: "is greater than", needsValue: true },
  { id: "lt", label: "is less than", needsValue: true },
];

function evalCondition(fieldValue, conditionId, conditionValue) {
  switch (conditionId) {
    case "not_empty":
      return fieldValue !== "";
    case "empty":
      return fieldValue === "";
    case "equals":
      return fieldValue === conditionValue;
    case "gt":
      return Number(fieldValue) > Number(conditionValue);
    case "lt":
      return Number(fieldValue) < Number(conditionValue);
    default:
      return true;
  }
}

// ── Parse DOM nodes back into segments ──────────────────────────────
function parseNodes(container) {
  const segs = [];
  for (const node of container.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      segs.push({ type: "text", value: node.textContent });
    } else if (node.nodeType === Node.ELEMENT_NODE && node.dataset.fieldId) {
      segs.push({
        type: "field",
        fieldId: node.dataset.fieldId,
        transform: node.dataset.transform || "none",
      });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // Recurse into any wrapper elements the browser might add (e.g. <span>)
      const inner = parseNodes(node);
      segs.push(...inner);
    }
  }
  return segs;
}

// ── Render segments into the contentEditable ────────────────────────
function renderToDOM(container, segments) {
  container.innerHTML = "";
  for (const seg of segments) {
    if (seg.type === "text") {
      container.appendChild(document.createTextNode(seg.value));
    } else {
      const pill = document.createElement("span");
      pill.className = "pill-inline";
      pill.contentEditable = "false";
      pill.dataset.fieldId = seg.fieldId;
      pill.dataset.transform = seg.transform || "none";
      pill.textContent = FIELDS.find((f) => f.id === seg.fieldId)?.label || seg.fieldId;
      if (seg.transform && seg.transform !== "none") {
        const badge = document.createElement("span");
        badge.className = "pill-badge";
        badge.textContent = ALL_TRANSFORMS.find((t) => t.id === seg.transform)?.label || "";
        pill.appendChild(badge);
      }
      container.appendChild(pill);
    }
  }
}

// ── Inline editable text builder ────────────────────────────────────
function TextBuilder({ segments, onChange, onPillClick }) {
  const editorRef = useRef(null);
  const lastSegmentsJSON = useRef("");

  // Sync segments → DOM only when segments change from outside
  useEffect(() => {
    const json = JSON.stringify(segments);
    if (json !== lastSegmentsJSON.current) {
      lastSegmentsJSON.current = json;
      renderToDOM(editorRef.current, segments);
    }
  }, [segments]);

  const syncFromDOM = useCallback(() => {
    const parsed = parseNodes(editorRef.current);
    const json = JSON.stringify(parsed);
    if (json !== lastSegmentsJSON.current) {
      lastSegmentsJSON.current = json;
      onChange(parsed);
    }
  }, [onChange]);

  const handleClick = useCallback(
    (e) => {
      const pill = e.target.closest(".pill-inline");
      if (pill) {
        e.preventDefault();
        onPillClick(pill.dataset.fieldId, pill.dataset.transform, pill);
      }
    },
    [onPillClick],
  );

  return (
    <div
      ref={editorRef}
      className="inline-editor"
      contentEditable
      suppressContentEditableWarning
      onInput={syncFromDOM}
      onClick={handleClick}
      data-placeholder="Type your text here…"
    />
  );
}

// ══════════════════════════════════════════════════════════════════════
// Main App
// ══════════════════════════════════════════════════════════════════════
export default function App() {
  const [fieldValues, setFieldValues] = useState({ name: "", age: "" });

  const [segments, setSegments] = useState([
    { type: "text", value: "Hello, " },
    { type: "field", fieldId: "name", transform: "none" },
    { type: "text", value: "!" },
  ]);

  // Per-field visibility rules: [{ fieldId, conditionId, value }]
  const [rules, setRules] = useState([]);

  // UI state
  const [insertMenuOpen, setInsertMenuOpen] = useState(false);
  const [activePill, setActivePill] = useState(null); // { fieldId, transform, element }

  const editorWrapperRef = useRef(null);

  // ── Handlers ────────────────────────────────────────────────────────
  const updateField = useCallback((id, val) => {
    setFieldValues((prev) => ({ ...prev, [id]: val }));
  }, []);

  const insertField = useCallback((fieldId) => {
    setSegments((prev) => [
      ...prev,
      { type: "field", fieldId, transform: "none" },
      { type: "text", value: " " },
    ]);
    setInsertMenuOpen(false);
  }, []);

  const handlePillClick = useCallback((fieldId, transform, element) => {
    setActivePill((prev) =>
      prev?.element === element ? null : { fieldId, transform, element },
    );
    setInsertMenuOpen(false);
  }, []);

  const updatePillTransform = useCallback(
    (newTransform) => {
      if (!activePill) return;
      activePill.element.dataset.transform = newTransform;
      // Update badge
      let badge = activePill.element.querySelector(".pill-badge");
      if (newTransform === "none") {
        if (badge) badge.remove();
      } else {
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "pill-badge";
          activePill.element.appendChild(badge);
        }
        badge.textContent = ALL_TRANSFORMS.find((t) => t.id === newTransform)?.label || "";
      }
      // Sync back
      const editor = editorWrapperRef.current?.querySelector(".inline-editor");
      if (editor) {
        const parsed = parseNodes(editor);
        setSegments(parsed);
      }
      setActivePill(null);
    },
    [activePill],
  );

  const removePill = useCallback(() => {
    if (!activePill) return;
    activePill.element.remove();
    const editor = editorWrapperRef.current?.querySelector(".inline-editor");
    if (editor) {
      const parsed = parseNodes(editor);
      setSegments(parsed);
    }
    setActivePill(null);
  }, [activePill]);

  // Close popover on outside click
  useEffect(() => {
    const handle = (e) => {
      if (activePill && !e.target.closest(".pill-popover") && !e.target.closest(".pill-inline")) {
        setActivePill(null);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [activePill]);

  // ── Per-field rule helpers ────────────────────────────────────────────
  // Fields currently used in the text
  const fieldsInText = [...new Set(
    segments.filter((s) => s.type === "field").map((s) => s.fieldId),
  )];

  // Fields that don't have a rule yet (available to add)
  const availableForRule = fieldsInText.filter(
    (fid) => !rules.some((r) => r.fieldId === fid),
  );

  const addRule = useCallback(() => {
    if (availableForRule.length === 0) return;
    setRules((prev) => [
      ...prev,
      { fieldId: availableForRule[0], conditionId: "not_empty", value: "" },
    ]);
  }, [availableForRule]);

  const updateRule = useCallback((index, patch) => {
    setRules((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }, []);

  const removeRule = useCallback((index) => {
    setRules((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // ── Rendered output ─────────────────────────────────────────────────
  // Build a map of fieldId → visible (true/false)
  const fieldVisibility = {};
  for (const fid of fieldsInText) {
    const rule = rules.find((r) => r.fieldId === fid);
    fieldVisibility[fid] = rule
      ? evalCondition(fieldValues[fid], rule.conditionId, rule.value)
      : true;
  }

  const renderedParts = segments.map((seg) => {
    if (seg.type === "text") return { text: seg.value, visible: true, style: {} };
    const visible = fieldVisibility[seg.fieldId];
    const raw = fieldValues[seg.fieldId] || "";
    return {
      text: applyTransform(raw, seg.transform),
      visible,
      style: getTransformStyle(seg.transform),
    };
  });

  // ── Render ──────────────────────────────────────────────────────────
  return (
    <div className="app">
      {/* ─── Canvas (left) ─── */}
      <main className="canvas">
        <div className="canvas-label">Preview</div>

        <h1 className="preview-text">
          {renderedParts.map((p, i) =>
            p.visible ? <span key={i} style={p.style}>{p.text}</span> : null,
          )}
          {renderedParts.every((p) => !p.visible || !p.text) && "\u00A0"}
        </h1>

        <div className="fields">
          {FIELDS.map((f) => (
            <label key={f.id} className="field-label">
              {f.label}
              <input
                className="field-input"
                type={f.type}
                placeholder={`Enter ${f.label.toLowerCase()}`}
                value={fieldValues[f.id]}
                onChange={(e) => updateField(f.id, e.target.value)}
                min={f.type === "number" ? 0 : undefined}
              />
            </label>
          ))}
        </div>
      </main>

      {/* ─── Settings panel (right) ─── */}
      <aside className="panel">
        <section className="panel-section">
          <h2 className="panel-heading">Text content</h2>
          <p className="panel-hint">
            Type your text and use <strong>+ Insert field</strong> to drop in
            live data. Click a pill to format or remove it.
          </p>

          <div className="editor-wrapper" ref={editorWrapperRef}>
            <TextBuilder
              segments={segments}
              onChange={setSegments}
              onPillClick={handlePillClick}
            />

            {/* Popover anchored near the editor */}
            {activePill && (
              <div className="pill-popover">
                <div className="popover-title">Format</div>
                {getTransformsForField(activePill.fieldId).map((t) => (
                  <button
                    key={t.id}
                    className={`popover-option ${activePill.transform === t.id ? "active" : ""}`}
                    onClick={() => updatePillTransform(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
                <button className="popover-remove" onClick={removePill}>
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="insert-area">
            <button
              className="insert-btn"
              onClick={() => {
                setInsertMenuOpen(!insertMenuOpen);
                setActivePill(null);
              }}
            >
              + Insert field
            </button>
            {insertMenuOpen && (
              <div className="insert-menu">
                {FIELDS.map((f) => (
                  <button
                    key={f.id}
                    className="insert-option"
                    onClick={() => insertField(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Per-field visibility rules */}
        <section className="panel-section">
          <h2 className="panel-heading">Visibility rules</h2>
          <p className="panel-hint">
            Show or hide individual fields based on conditions. Each field can
            have one rule.
          </p>

          {rules.map((rule, i) => {
            const cond = CONDITIONS.find((c) => c.id === rule.conditionId);
            // Fields available for this row: current field + any still unused
            const fieldOptions = fieldsInText.filter(
              (fid) => fid === rule.fieldId || !rules.some((r, ri) => ri !== i && r.fieldId === fid),
            );
            return (
              <div key={i} className="rule-row">
                <span className="rule-label">Show</span>
                <select
                  className="rule-select"
                  value={rule.fieldId}
                  onChange={(e) => updateRule(i, { fieldId: e.target.value })}
                >
                  {fieldOptions.map((fid) => (
                    <option key={fid} value={fid}>
                      {FIELDS.find((f) => f.id === fid)?.label}
                    </option>
                  ))}
                </select>

                <span className="rule-label">when it</span>
                <select
                  className="rule-select"
                  value={rule.conditionId}
                  onChange={(e) => updateRule(i, { conditionId: e.target.value })}
                >
                  {CONDITIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>

                {cond?.needsValue && (
                  <input
                    className="rule-input"
                    type="text"
                    value={rule.value}
                    onChange={(e) => updateRule(i, { value: e.target.value })}
                    placeholder="value"
                  />
                )}

                <button
                  className="rule-remove-btn"
                  onClick={() => removeRule(i)}
                  title="Remove rule"
                >
                  ×
                </button>
              </div>
            );
          })}

          {availableForRule.length > 0 && (
            <button className="add-rule-btn" onClick={addRule}>
              + Add condition
            </button>
          )}

          {fieldsInText.length === 0 && (
            <p className="panel-hint" style={{ fontStyle: "italic" }}>
              Insert a field into your text first.
            </p>
          )}
        </section>
      </aside>
    </div>
  );
}
