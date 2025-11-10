
(function () {
  const form = document.getElementById('calcForm');
  const results = document.getElementById('results');
  const summaryContainer = document.getElementById('summaryTableContainer');
  const explanation = document.getElementById('explanation');
  const resetBtn = document.getElementById('resetBtn');
  const currentYearInput = document.getElementById('currentYear');

  // Pre-fill current tax year
  const now = new Date();
  currentYearInput.value = now.getFullYear();

  // Map property type to a default recovery period (years)
  const recoveryPeriods = {
    residential: 27.5,
    nonresidential: 39,
    landimprovement: 15,
    personal: 5
  };

  function formatCurrency(v) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function monthsBetween(a, b) {
    // a and b are Date objects; returns decimal years approximated by days/365.25
    const msPerDay = 24 * 60 * 60 * 1000;
    const days = (b - a) / msPerDay;
    return days / 365.25;
  }

  function buildSummaryTable(rows) {
    const table = document.createElement('table');
    const tbody = document.createElement('tbody');

    rows.forEach(([label, value]) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = label;
      const td = document.createElement('td');
      td.innerHTML = value;
      tr.appendChild(th);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    return table;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Read form inputs
    const propertyType = document.getElementById('propertyType').value;
    const pisDateStr = document.getElementById('pisDate').value;
    const costBasis = parseFloat(document.getElementById('costBasis').value || 0);
    const landValue = parseFloat(document.getElementById('landValue').value || 0);
    const bonus = document.querySelector('input[name="bonus"]:checked').value === 'yes';
    const currentYear = parseInt(document.getElementById('currentYear').value, 10) || now.getFullYear();
    const priorDep = parseFloat(document.getElementById('priorDep').value || 0);

    // Basic validation
    if (!pisDateStr) {
      alert('Please enter the placed-in-service date.');
      return;
    }
    if (costBasis <= 0) {
      alert('Please enter a valid cost basis.');
      return;
    }
    if (landValue < 0) {
      alert('Please enter a valid land value (0 or more).');
      return;
    }
    const pisDate = new Date(pisDateStr);
    const endOfTaxYear = new Date(currentYear, 11, 31, 23, 59, 59); // Dec 31 at end-of-day

    // Compute depreciable basis
    const depreciableBasis = Math.max(0, costBasis - landValue);

    // Recovery period
    const recoveryYears = recoveryPeriods[propertyType] || 27.5;

    // Years elapsed (fractional) from placed-in-service to end of tax year
    let yearsElapsed = 0;
    if (pisDate <= endOfTaxYear) {
      yearsElapsed = monthsBetween(pisDate, endOfTaxYear);
      if (yearsElapsed < 0) yearsElapsed = 0;
    } else {
      yearsElapsed = 0;
    }

    // Clamp at recovery period (can't exceed full recovery)
    const yearsElapsedClamped = Math.min(yearsElapsed, recoveryYears);

    // Bonus handling (simple demo assumption: 100% bonus applied in PIS year if selected)
    const bonusAmount = bonus ? depreciableBasis : 0;
    const basisAfterBonus = Math.max(0, depreciableBasis - bonusAmount);

    const annualDepreciation = basisAfterBonus / recoveryYears;

    // Expected cumulative depreciation to date:
    // - If bonus was taken, bonusAmount counts immediately in the placed-in-service year.
    // - Then straight-line on remaining basis for the elapsed (clamped) years.
    const cumulativeExpectedDep = bonusAmount + (annualDepreciation * yearsElapsedClamped);

    // Compute §481(a) catch-up amount (difference between expected and prior taken)
    const catchUp = Math.max(0, cumulativeExpectedDep - priorDep);

    // Prepare rows for table
    const rows = [
      ['Cost basis', formatCurrency(costBasis)],
      ['Land value', formatCurrency(landValue)],
      ['Depreciable basis', formatCurrency(depreciableBasis)],
      ['Property type / recovery period', `${propertyType} — ${recoveryYears} years`],
      ['Placed-in-service date', pisDate.toLocaleDateString()],
      ['Current tax year end', endOfTaxYear.toLocaleDateString()],
      ['Years elapsed (to date)', `${yearsElapsed.toFixed(3)} yrs`],
      ['Bonus depreciation selected', bonus ? 'Yes (assumed 100% for demo)' : 'No'],
      ['Bonus amount (demo assumption)', formatCurrency(bonusAmount)],
      ['Remaining basis after bonus', formatCurrency(basisAfterBonus)],
      ['Annual depreciation (post-bonus)', formatCurrency(annualDepreciation)],
      ['Expected cumulative depreciation to date', formatCurrency(cumulativeExpectedDep)],
      ['Prior depreciation taken', formatCurrency(priorDep)],
      ['Estimated §481(a) catch-up (this calculation)', formatCurrency(catchUp)]
    ];

    // Render results
    summaryContainer.innerHTML = '';
    summaryContainer.appendChild(buildSummaryTable(rows));

    explanation.innerHTML = [
      `<p class="note"><strong>How this estimate is computed:</strong> This demo uses straight-line depreciation over the selected recovery period. If "Bonus depreciation" is selected, the calculator assumes a 100% bonus deduction of the depreciable basis in the placed-in-service year (an illustrative simplification). The §481(a) catch-up shown is the positive difference between the expected cumulative depreciation to date and the prior depreciation you indicate.</p>`,
      `<p class="note"><strong>Disclaimer:</strong> This is simplified and for illustration only. Real §481(a) calculations depend on detailed facts, tax conventions (mid-month/mid-quarter), class lives, and any prior property-by-property depreciation elections. Consult a tax professional for precise computations.</p>`
    ].join('');

    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth' });
  });

  resetBtn.addEventListener('click', function () {
    form.reset();
    currentYearInput.value = now.getFullYear();
    summaryContainer.innerHTML = '';
    explanation.innerHTML = '';
    results.hidden = true;
  });
})();
```