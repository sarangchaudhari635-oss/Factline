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

                        const header = document.createElement('div');
                        header.className = 'card-header';
                        const trendingNow = document.createElement('span');
                        trendingNow.className = 'trending-now';
                        trendingNow.textContent = 'Trending Now';
                        const label = document.createElement('span');
                        label.className = `label ${severity}`;
                        label.textContent = `${sevIcon} ${severity.replace('-', ' ').toUpperCase()}`;
                        header.appendChild(trendingNow);
                        header.appendChild(label);
                        card.appendChild(header);

                        const h4 = document.createElement('h4');
                        h4.textContent = trend.headline || 'No headline';
                        card.appendChild(h4);

                        const p = document.createElement('p');
                        p.className = 'card-description';
                        p.textContent = (trend.sampleClaim && trend.sampleClaim.original_text) || 'False claim detected';
                        card.appendChild(p);

                        const footer = document.createElement('div');
                        footer.className = 'card-footer';
                        const social = document.createElement('div');
                        social.className = 'social-stats';
                        const mentions = document.createElement('span');
                        mentions.innerHTML = `<i class="fas fa-comments"></i> Mentions <br> ${trend.mentionsCount}`;
                        const firstSeen = document.createElement('span');
                        firstSeen.innerHTML = `<i class="fas fa-eye"></i> First Seen <br> ${new Date(trend.firstSeen).toLocaleDateString()}`;
                        social.appendChild(mentions);
                        social.appendChild(firstSeen);

                        const meta = document.createElement('div');
                        meta.className = 'card-meta';
                        const time = document.createElement('span');
                        time.innerHTML = `<i class="far fa-clock"></i> ${new Date(trend.lastSeen).toLocaleString()}`;
                        meta.appendChild(time);

                        footer.appendChild(social);
                        footer.appendChild(meta);
                        card.appendChild(footer);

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
        const evidenceText = (v.evidence && v.evidence.length > 0) ? v.evidence[0].note : 'No evidence available';

        // Build result DOM safely to avoid XSS
        results.innerHTML = '';
        const box = document.createElement('div');
        box.style.background = '#f5f5f5';
        box.style.borderLeft = `4px solid ${labelColor}`;
        box.style.padding = '16px';
        box.style.borderRadius = '4px';

        const title = document.createElement('div');
        title.style.fontSize = '20px';
        title.style.color = labelColor;
        title.style.fontWeight = 'bold';
        title.style.marginBottom = '8px';
        title.textContent = labelText;

        const conf = document.createElement('div');
        conf.style.fontSize = '12px';
        conf.style.color = '#666';
        conf.style.marginBottom = '8px';
        const confPct = (v.confidence && !isNaN(v.confidence)) ? Math.round(v.confidence * 100) : 0;
        conf.textContent = `Confidence: ${confPct}%`;

        const evidence = document.createElement('div');
        evidence.style.fontSize = '13px';
        evidence.style.color = '#333';
        evidence.style.marginTop = '8px';
        evidence.textContent = evidenceText;

        box.appendChild(title);
        box.appendChild(conf);
        box.appendChild(evidence);
        results.appendChild(box);
      }).catch(err => {
        results.innerHTML = '';
        const errDiv = document.createElement('div');
        errDiv.style.color = '#cc0000';
        errDiv.style.padding = '8px';
        errDiv.textContent = 'Error checking claim. Please try again.';
        results.appendChild(errDiv);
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
