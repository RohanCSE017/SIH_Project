import React, { useState, useEffect } from 'react';
import { FileText, X, Download } from 'lucide-react';

export function ModelCardModal({ onClose }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    fetch('/x_model_evidence.json')
      .then(r => r.json())
      .then(json => setData(json))
      .catch(e => console.error(e));
  }, []);

  const fusedModel = data.find(d => d.model.includes('Fused')) || {};

  const markdownContent = `# Model Card: SANKALP Predictive Engine

## 1. Intended Use
The SANKALP AI Predictive Engine is designed as a **decision-support tool** for Medical and Welfare officers to identify uniformed personnel at risk of acute stress or burnout. 
**Out of scope:** It is NOT a diagnostic tool. It must NOT be used for disciplinary actions, performance reviews, or surveillance.

## 2. Data & Privacy
- **Training Data:** The model was trained entirely on synthetic data generated to match the statistical distributions of real-world operational stressors.
- **Privacy:** Processed via k-anonymity (k>=5). Direct identifiers are stripped before inference.

## 3. Model Architecture
- Fused multi-modal logistic regression using 12 features.
- Inputs include physiological deviations (e.g. resting HR), duty history (shifts, night patrols), and self-reported check-ins.

## 4. Evaluation (Synthetic Baseline)
- Sensitivity (High/Critical): ${fusedModel.sensitivity || 'N/A'}%
- Specificity: ${fusedModel.specificity || 'N/A'}%
- PR-AUC: ${fusedModel.pr_auc || 'N/A'}

## 5. Known Limitations
- The model may over-index on sleep deprivation if self-reported data is missing.
- It has not been calibrated for high-altitude acclimatization beyond 3000m.

## 6. Human Oversight
- Every intervention requires a "Human-in-the-Loop" cryptographic sign-off.
`;

  const handleDownload = () => {
    const blob = new Blob([markdownContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SANKALP_Model_Card.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm animate-fade-in p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <FileText className="h-5 w-5 text-purple-400" />
            AI Model Card & Limitations
          </h2>
          <div className="flex gap-2">
            <button onClick={handleDownload} className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded text-xs flex items-center gap-1 transition">
              <Download className="h-3.5 w-3.5" /> Download .MD
            </button>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800 rounded transition">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto prose prose-invert prose-sm max-w-none text-slate-300">
          <div dangerouslySetInnerHTML={{ __html: markdownContent.replace(/\n/g, '<br/>').replace(/##/g, '<h3 class="text-purple-400 mt-4 mb-2 font-bold">').replace(/#/g, '<h2 class="text-xl text-white font-bold mb-4">').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
        </div>
      </div>
    </div>
  );
}

export function ModelCardButton() {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-xl transition border border-slate-700 font-semibold"
      >
        <FileText className="h-4 w-4 text-purple-400" /> View Model Card
      </button>
      {isOpen && <ModelCardModal onClose={() => setIsOpen(false)} />}
    </>
  );
}
