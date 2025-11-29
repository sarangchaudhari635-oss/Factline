// You can add your JavaScript code here for interactivity.
// For example:
// - Dynamic loading of trending news
// - Handling navigation clicks
// - Any form submissions or API calls

document.addEventListener('DOMContentLoaded', () => {
    console.log('FactLine website loaded!');

    // Load and display trending claims
    function loadTrending() {
        const container = document.getElementById('trending-cards-container');
        if (!container) return;
        
        fetch('/api/trends')
            .then(r => r.json())
            .then(data => {
                console.log('trends:', data);
                if (data && data.value && data.value.length > 0) {
                    container.innerHTML = '';
                    data.value.forEach(trend => {
                        const severity = trend.mentionsCount > 50 ? 'critical' : trend.mentionsCount > 10 ? 'high-risk' : 'medium';
                        const sevIcon = severity === 'critical' ? '🔴' : severity === 'high-risk' ? '🟠' : '🟡';
                        const card = document.createElement('div');
                        card.className = 'trending-card';
                        card.innerHTML = `
                            <div class="card-header">
                                <span class="trending-now">Trending Now</span>
                                <span class="label ${severity}">${sevIcon} ${severity.replace('-', ' ').toUpperCase()}</span>
                            </div>
                            <h4>${trend.headline}</h4>
                            <p class="card-description">${trend.sampleClaim?.original_text || 'False claim detected'}</p>
                            <div class="card-footer">
                                <div class="social-stats">
                                    <span><i class="fas fa-comments"></i> Mentions <br> ${trend.mentionsCount}</span>
                                    <span><i class="fas fa-eye"></i> First Seen <br> ${new Date(trend.firstSeen).toLocaleDateString()}</span>
                                </div>
                                <div class="card-meta">
                                    <span><i class="far fa-clock"></i> ${new Date(trend.lastSeen).toLocaleString()}</span>
                                </div>
                            </div>
                        `;
                        container.appendChild(card);
                    });
                }
            }).catch(err => console.warn('Could not load trends:', err));
    }

    // Load trending on page load
    loadTrending();
    // Refresh every 30 seconds
    setInterval(loadTrending, 30000);

    // Wire up verifier button if present
    window.verifyInfo = function verifyInfo() {
        const input = document.getElementById('inputText');
        const results = document.getElementById('results');
        if (!input || !results) return;
        const text = input.value || input.innerText || '';
        if (!text.trim()) { results.textContent = 'Please enter text to verify'; return; }
        results.innerHTML = '<div style="color:#888;">Checking claim...</div>';
        fetch('/api/claims', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        })
        .then(r => r.json())
        .then(json => {
            const v = json.verdict || {};
            const labelColor = v.label === 'true' ? '#00aa00' : v.label === 'false' ? '#cc0000' : '#ff9900';
            const labelText = v.label === 'true' ? '✓ TRUE' : v.label === 'false' ? '✗ FALSE' : '? UNVERIFIABLE';
            const evidence = (v.evidence && v.evidence.length > 0) ? v.evidence[0].note : 'No evidence available';
            results.innerHTML = `
                <div style="background:#f5f5f5; border-left:4px solid ${labelColor}; padding:16px; border-radius:4px;">
                    <div style="font-size:20px; color:${labelColor}; font-weight:bold; margin-bottom:8px;">${labelText}</div>
                    <div style="font-size:12px; color:#666; margin-bottom:8px;">Confidence: ${Math.round(v.confidence * 100)}%</div>
                    <div style="font-size:13px; color:#333; margin-top:8px;">${evidence}</div>
                </div>
            `;
        }).catch(err => {
            results.innerHTML = '<div style="color:#cc0000; padding:8px;">Error checking claim. Please try again.</div>';
            console.error(err);
        });
    }
});





// Elements
const claimInput = document.getElementById('claim-input');
const sourceUrlInput = document.getElementById('source-url');
const checkBtn = document.getElementById('check-btn');
const spinner = document.getElementById('spinner');
const resultBox = document.getElementById('result');
const verdictText = document.getElementById('verdict-text');
const confidenceText = document.getElementById('confidence-text');
const explanationText = document.getElementById('explanation-text');
const evidenceList = document.getElementById('evidence-list');
const rawOutput = document.getElementById('raw-output');
const errorBox = document.getElementById('error');

async function postClaimToBackend(claim, sourceUrl) {
  // Adjust endpoint if your backend uses a different path
  const endpoint = '/factcheck';

  const payload = {
    claim: claim,
    source_url: sourceUrl || ''
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
      // If your backend expects an auth header from the frontend, add it here:
      // 'x-factline-key': 'your-frontend-secret'
    },
    body: JSON.stringify(payload),
    credentials: 'same-origin' // adjust if your backend is cross-origin
  });

  if (!res.ok) {
    const text = await res.text().catch(()=>null);
    throw new Error(text || `Server error ${res.status}`);
  }
  return res.json();
}

function showSpinner(on = true) {
  spinner.style.display = on ? 'inline' : 'none';
  checkBtn.disabled = on;
}

function clearResult() {
  resultBox.classList.add('hidden');
  errorBox.classList.add('hidden');
  evidenceList.innerHTML = '';
  rawOutput.textContent = '';
}

function displayResult(data) {
  // defensive defaults
  const verdict = data.verdict || 'unverified';
  const confidence = (typeof data.confidence === 'number') ? data.confidence : parseFloat(data.confidence) || 0;
  const explanation = data.explanation || '';
  const evidence = Array.isArray(data.evidence) ? data.evidence : (data.evidence ? JSON.parse(data.evidence) : []);

  verdictText.textContent = verdict;
  confidenceText.textContent = `${Math.round(confidence * 100)}%`;
  explanationText.textContent = explanation;

  evidenceList.innerHTML = '';
  if (evidence.length) {
    evidence.forEach(ev => {
      const li = document.createElement('li');
      li.textContent = ev;
      evidenceList.appendChild(li);
    });
  } else {
    const li = document.createElement('li'); li.textContent = 'No short sources provided'; evidenceList.appendChild(li);
  }

  // show raw LLM output for debugging/judges (optional)
  rawOutput.textContent = data.llm_raw ? `Raw: ${data.llm_raw}` : '';

  resultBox.classList.remove('hidden');
}

checkBtn.addEventListener('click', async () => {
  clearResult();

  const claim = claimInput.value.trim();
  const sourceUrl = sourceUrlInput.value.trim();

  if (!claim) {
    errorBox.textContent = 'Please enter a claim to check.';
    errorBox.classList.remove('hidden');
    return;
  }

  // small client-side sanitization / length guard
  if (claim.length > 2000) {
    errorBox.textContent = 'Claim too long. Please shorten to under 2000 characters.';
    errorBox.classList.remove('hidden');
    return;
  }

  showSpinner(true);
  try {
    const data = await postClaimToBackend(claim, sourceUrl);
    displayResult(data);
  } catch (err) {
    console.error(err);
    errorBox.textContent = `Error: ${err.message || 'Failed to check claim'}`;
    errorBox.classList.remove('hidden');
  } finally {
    showSpinner(false);
  }
});
