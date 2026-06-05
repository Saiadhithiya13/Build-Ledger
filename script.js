function toggleTheme() {
  const root = document.documentElement;
  if (root.getAttribute('data-theme') === 'dark') {
    root.removeAttribute('data-theme');
    localStorage.setItem('bl_theme', 'light');
  } else {
    root.setAttribute('data-theme', 'dark');
    localStorage.setItem('bl_theme', 'dark');
  }
}

let loggedInUser = localStorage.getItem('bl_user') || null;
let registeredUser = null;
let loggedInRoles = JSON.parse(localStorage.getItem('bl_roles')) || ['buyer', 'builder', 'agent'];

function handleCredentialResponse(response) {
  const base64Url = response.credential.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
  }).join(''));

  const payload = JSON.parse(jsonPayload);
  loggedInUser = payload.name;
  localStorage.setItem('bl_user', loggedInUser);
  updateUserUI();
  showPage('dashboard');
}

window.onload = function () {
  setTimeout(() => {
    if (window.google) {
      google.accounts.id.initialize({
        client_id: "973984231192-to9h2h3lgqq1fe6p35s0vc1emg23rvp5.apps.googleusercontent.com",
        callback: handleCredentialResponse
      });
      const googleBtn = document.getElementById("google-btn-login");
      if (googleBtn) {
        google.accounts.id.renderButton(googleBtn, { theme: "outline", size: "large", type: "standard", width: 170 });
      }
    }
  }, 500); // Delayed slightly to ensure SDK loads asynchronously
};

function updateUserUI() {
  const actionsContainer = document.getElementById('nav-actions');
  const restrictedNav = document.getElementById('restricted-nav-links');
  const dashWelcome = document.getElementById('dash-welcome');

  if (loggedInUser) {
    if (restrictedNav) restrictedNav.style.display = 'flex';
    if (actionsContainer) {
      actionsContainer.innerHTML = `<span style="font-weight:600;color:var(--blue-600);">👤 ${loggedInUser}</span> <button class="nav-link" style="border:none;background:none;font-family:'DM Sans',sans-serif;" onclick="doLogout(); document.getElementById('navLinksMenu').classList.remove('open');">Log Out</button>`;
    }
    if (dashWelcome) {
      dashWelcome.innerText = `Welcome, ${loggedInUser}`;
    }

    // Persist session
    localStorage.setItem('bl_user', loggedInUser);
    localStorage.setItem('bl_roles', JSON.stringify(loggedInRoles));

    // Show/Hide admin overlay on pricing page
    const adminOverlay = document.getElementById('admin-lock-overlay');
    if (adminOverlay) adminOverlay.style.display = 'none';

    // Apply role-based access control to the dashboard tabs
    const tabBuyer = document.getElementById('tab-buyer');
    const tabBuilder = document.getElementById('tab-builder');
    const tabAgent = document.getElementById('tab-agent');

    if (tabBuyer) tabBuyer.style.display = loggedInRoles.includes('buyer') ? 'inline-block' : 'none';
    if (tabBuilder) tabBuilder.style.display = loggedInRoles.includes('builder') ? 'inline-block' : 'none';
    if (tabAgent) tabAgent.style.display = loggedInRoles.includes('agent') ? 'inline-block' : 'none';

    // Auto-switch to the first allowed role if current role is hidden
    if (loggedInRoles.length > 0) {
      const activeTabStr = document.querySelector('.role-tab.active')?.innerText.toLowerCase();
      if (!loggedInRoles.includes(activeTabStr)) {
        const firstTab = document.getElementById('tab-' + loggedInRoles[0]);
        if (firstTab) switchRole(firstTab, loggedInRoles[0]);
      }
    }

  } else {
    if (restrictedNav) restrictedNav.style.display = 'none';
    if (actionsContainer) {
      actionsContainer.innerHTML = `<button class="nav-login" onclick="showPage('login'); document.getElementById('navLinksMenu').classList.remove('open');">Log In</button>
      <button class="nav-cta" onclick="showPage('signup'); document.getElementById('navLinksMenu').classList.remove('open');">Get Started</button>`;
    }
    if (dashWelcome) {
      dashWelcome.innerText = `Welcome, Guest`;
    }
    const adminOverlay = document.getElementById('admin-lock-overlay');
    if (adminOverlay) adminOverlay.style.display = 'flex';

    localStorage.removeItem('bl_user');
    localStorage.removeItem('bl_roles');
  }
}

function doLogin() {
  const emailInput = document.getElementById('login-email');

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput || !emailInput.value.trim()) {
    alert("Please enter your email address to log in.");
    return;
  }
  if (!emailRegex.test(emailInput.value.trim())) {
    alert("Please enter a valid email address.");
    return;
  }

  if (registeredUser) {
    loggedInUser = registeredUser;
  } else {
    let namePart = emailInput.value.split('@')[0].replace(/\./g, ' ');
    loggedInUser = namePart.replace(/\b\w/g, c => c.toUpperCase());
    loggedInRoles = ['buyer', 'builder', 'agent']; // Give full access to legacy users for demo
  }
  updateUserUI();
  showPage('dashboard');
}

function doSignup() {
  const fName = document.getElementById('signup-fname');
  const lName = document.getElementById('signup-lname');
  const emailInput = document.getElementById('signup-email');
  const phoneInput = document.getElementById('signup-phone');

  if (!fName || !fName.value.trim()) {
    alert("Please enter your First Name to create an account.");
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailInput || !emailRegex.test(emailInput.value.trim())) {
    alert("Please enter a valid email address (e.g. you@example.com).");
    return;
  }

  const phoneRegex = /^\+?[\d\s\-]{10,15}$/;
  if (!phoneInput || !phoneRegex.test(phoneInput.value.trim())) {
    alert("Please enter a valid mobile number (10 digits).");
    return;
  }

  // Capture selected roles
  const activeRoleEls = document.querySelectorAll('.role-option.selected .role-option-text');
  loggedInRoles = Array.from(activeRoleEls).map(el => el.innerText.toLowerCase());

  if (loggedInRoles.length === 0) {
    loggedInRoles = ['buyer']; // Default safeguard
  }

  if (fName && fName.value) {
    registeredUser = fName.value + (lName && lName.value ? ' ' + lName.value : '');
  } else {
    registeredUser = 'New User';
  }
  showPage('login');
}

function doLogout() {
  loggedInUser = null;
  updateUserUI();
  showPage('home');
}

function performSearch() {
  const query = document.getElementById('search-input')?.value.toLowerCase() || '';
  const queryTerms = query.split(/\s+/).filter(t => t.length > 0);

  const priceFilter = document.getElementById('search-price')?.value || 'Any Price';
  const typeFilter = document.getElementById('search-type')?.value || 'Any Type';
  const bhkFilter = document.getElementById('search-bhk')?.value || 'Any BHK';

  const activeChips = Array.from(document.querySelectorAll('.filter-chips .chip.active')).map(c => c.innerText);
  const isVerifiedOnly = activeChips.includes('✓ Verified Only');
  const isUnderConstruction = activeChips.includes('Under Construction');
  const isReady = activeChips.includes('Ready to Move');
  const isRERA = activeChips.includes('RERA Registered');

  const cards = document.querySelectorAll('.prop-grid .prop-card');

  cards.forEach(card => {
    const textContent = card.innerText.toLowerCase();

    const priceText = card.querySelector('.prop-card-price')?.innerText || '';
    let priceInLakhs = 0;

    if (priceText.includes('Cr')) {
      const val = parseFloat(priceText.replace(/[^\d\.]/g, ''));
      priceInLakhs = val * 100;
    } else if (priceText.includes('L')) {
      priceInLakhs = parseFloat(priceText.replace(/[^\d\.]/g, ''));
    }

    let matchesQuery = queryTerms.length === 0 || queryTerms.every(term => textContent.includes(term));

    let matchesPrice = true;
    if (priceFilter === 'Under ₹50L') matchesPrice = priceInLakhs > 0 && priceInLakhs < 50;
    else if (priceFilter === '₹50L–1Cr') matchesPrice = priceInLakhs >= 50 && priceInLakhs < 100;
    else if (priceFilter === '₹1Cr–2Cr') matchesPrice = priceInLakhs >= 100 && priceInLakhs <= 200;
    else if (priceFilter === '₹2Cr+') matchesPrice = priceInLakhs > 200;

    let matchesType = true;
    if (typeFilter !== 'Any Type') {
      const tFilter = typeFilter.toLowerCase();
      if (tFilter === 'apartment') {
        matchesType = textContent.includes('apartment') || textContent.includes('flat') || textContent.includes('3 bhk — dlf');
      } else {
        matchesType = textContent.includes(tFilter);
      }
    }

    let matchesBhk = true;
    if (bhkFilter !== 'Any BHK') {
      if (bhkFilter === '4+ BHK') {
        matchesBhk = textContent.includes('4 bhk') || textContent.includes('5 bhk');
      } else {
        matchesBhk = textContent.includes(bhkFilter.toLowerCase());
      }
    }

    let matchesChips = true;
    if (isVerifiedOnly && !textContent.includes('✓ verified')) matchesChips = false;
    if (isUnderConstruction && !textContent.includes('under const')) matchesChips = false;
    if (isReady && !textContent.includes('ready')) matchesChips = false;
    if (isRERA && !textContent.includes('rera')) matchesChips = false;
    if (activeChips.includes('Gov. Linked') && !(textContent.includes('hmda') || textContent.includes('rera') || textContent.includes('✓ verified'))) {
      matchesChips = false;
    }

    if (matchesQuery && matchesPrice && matchesType && matchesBhk && matchesChips) {
      card.style.display = 'block';
    } else {
      card.style.display = 'none';
    }
  });
}

function toggleChip(element) {
  if (element.innerText === 'All Listings') {
    document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('active'));
    element.classList.add('active');
  } else {
    document.querySelector('.filter-chips .chip:first-child').classList.remove('active');
    element.classList.toggle('active');

    const activeChips = document.querySelectorAll('.filter-chips .chip.active');
    if (activeChips.length === 0) {
      document.querySelector('.filter-chips .chip:first-child').classList.add('active');
    }
  }
  performSearch();
}

function showInfoPage(category, title) {
  document.getElementById('info-category').innerText = category;
  document.getElementById('info-title').innerText = title;

  let content = '';
  if (title === 'About Us') {
    content = '<p><b>BuildLedger</b> is India’s first digitally native real estate verification platform. Founded in 2024, our mission is to eliminate fraud and delays in property transactions by providing absolute transparency through direct government integration and AI-driven document analysis.</p><p>We believe that buying a home or investing in land should be the most secure transaction you ever make.</p>';
  } else if (title === 'Careers') {
    content = '<p>We are a passionate team of engineers, legal experts, and real estate veterans. If you are driven by the desire to bring transparency to the property market, we want you on our team.</p><p><b>Open Roles:</b><br>- Senior AI/ML Engineer (Bangalore)<br>- Real Estate Legal Associate (Remote)<br>- Frontend UX Developer (Remote)</p>';
  } else if (title === 'Press') {
    content = '<p>For media inquiries, interview requests, and press assets, please contact our media relations team.</p><p><b>Email:</b> press@buildledger.com<br><b>Phone:</b> +91 800-000-0001</p>';
  } else if (title === 'Contact') {
    content = '<p>We are here to help you secure your property transactions. Reach out to our support team 24/7.</p><p><b>General Support:</b> support@buildledger.com<br><b>Verification Issues:</b> verify@buildledger.com<br><b>Phone:</b> +91 800-000-0000</p><p><b>HQ Address:</b><br>BuildLedger Tower, 4th Floor<br>HSR Layout Sector 2, Bengaluru, Karnataka 560102</p>';
  } else if (title === 'Terms of Service') {
    content = '<p>The details of our TOS outline the legal basis of using BuildLedger. By creating an account, you agree to our policies regarding acceptable use, verification liability boundaries, and dispute resolution logic.</p><p>All AI-generated verification reports are supplementary to professional legal counsel and should not be used as the sole basis for transactional disputes.</p>';
  } else if (title === 'Privacy Policy') {
    content = '<p>Your data privacy is our highest priority. All uploaded sale deeds and sensitive documents are encrypted via AES-256 and stored securely in localized Indian servers.</p><p>We strictly do not sell, rent, or distribute personal property details to third-party ad networks or unverified agents without explicit opt-in consent.</p>';
  } else if (title === 'RERA Compliance') {
    content = '<p>BuildLedger acts as a neutral verification layer complying with all Real Estate (Regulation and Development) Act, 2016 guidelines.</p><p>Our dashboards interface directly with state portals (e.g., K-RERA, MahaRERA) to stream strictly public compliance records safely to buyers.</p>';
  } else if (title === 'Data Security') {
    content = '<p>Our infrastructure is hosted on ISO 27001 certified servers within India. We utilize multi-factor authentication, regular penetration testing, and role-based access control to ensure that property records cannot be altered or accessed by unauthorized individuals.</p>';
  }

  document.getElementById('info-body').innerHTML = content;
  showPage('info');
}

// Property Data for Dynamic Profiles
const propertyData = {
  "Prestige Skyline 3BHK": {
    price: "₹1.85 Cr", location: "Koramangala, Bengaluru", type: "3 BHK Apartment", address: "Survey No. 142/3, Koramangala 5th Block, Bengaluru — 560095", sqft: "1,650", carpet: "1,310", floor: "3rd / 12", facing: "East", age: "5–7 years", legal: "Clear", verified: true, score: 90,
    timeline: [
      { date: "March 2023 — Present", event: "Mr. Vikram Nair (Current Owner)", detail: "Registered Sale Deed · Doc No. BNG/2023/88421 · Sub-Registrar, Koramangala" },
      { date: "January 2019 – March 2023", event: "Ms. Deepa Ramachandran", detail: "Registered Sale Deed · Doc No. BNG/2019/44122 · Original allottee from builder" },
      { date: "2016 – 2019", event: "Prestige Estates Ltd. (Builder/Developer)", detail: "Original construction and BBMP approval · Completion Certificate issued 2018" },
      { date: "2013", event: "Land Acquisition — Mr. H. Krishnappa", detail: "Agricultural land converted to residential · Karnataka govt. order 2012" }
    ]
  },
  "Sobha City 2BHK Chennai": {
    price: "₹94 L", location: "Anna Nagar, Chennai", type: "2 BHK Flat", address: "Block 4, Sobha City, Anna Nagar West, Chennai — 600040", sqft: "1,100", carpet: "850", floor: "8th / 15", facing: "North", age: "2-4 years", legal: "Clear", verified: true, score: 85,
    timeline: [
      { date: "Aug 2021 — Present", event: "Mr. R. Karthik", detail: "Purchased outright · Doc No. CHN/2021/6120" },
      { date: "2019 – 2021", event: "Sobha Developers", detail: "Project Execution & CMDA Approvals" }
    ]
  },
  "Embassy Springs Villa": {
    price: "₹3.2 Cr", location: "Devanahalli, Bengaluru", type: "4 BHK Villa", address: "Plot 42, Embassy Springs, Devanahalli, Bengaluru — 562110", sqft: "2,800", carpet: "2,400", floor: "G+1", facing: "West", age: "Under Construction", legal: "Verification Pending", verified: false, score: 65,
    timeline: [
      { date: "Oct 2023 — Present", event: "Mr. Anil Kumar", detail: "Title transfer pending final builder NOC" },
      { date: "2020 – 2023", event: "Embassy Group", detail: "Phase 2 plot demarcation and basic infrastructure" },
      { date: "2017", event: "Land acquisition", detail: "Converted from agricultural land. Details under review." }
    ]
  },
  "Cyber City Office Space": {
    price: "₹2.75 Cr", location: "Sector 25, Gurugram", type: "Commercial Office", address: "Tower B, Cyber City, Sector 25, Gurugram — 122002", sqft: "2,200", carpet: "1,950", floor: "12th / 20", facing: "South-East", age: "1 year", legal: "Disputed", verified: false, score: 72,
    timeline: [
      { date: "Dec 2023 — Present", event: "TechVision Solutions LLP", detail: "Commercial lease & subsequent purchase (Disputed)" },
      { date: "2021 – 2023", event: "DLF Cyber City Developers", detail: "Initial commercial allotment" }
    ]
  },
  "Hyderabad North Plot": {
    price: "₹45 L", location: "Kompally, Hyderabad", type: "Plot 200 sqyd", address: "Plot No. 18, Phase 2, North Hub, Kompally, Hyderabad — 500014", sqft: "1,800", carpet: "-", floor: "-", facing: "North", age: "New", legal: "Clear", verified: true, score: 95,
    timeline: [
      { date: "Feb 2024", event: "HMDA Approved Layout Developer", detail: "Registered Sale Deed · Doc No. HYD/2024/2930" },
      { date: "2022 – 2024", event: "Local Farmers Alliance", detail: "Land pooling and HMDA conversion" }
    ]
  },
  "DLF New Town Heights 3BHK": {
    price: "₹1.2 Cr", location: "New Town, Kolkata", type: "3 BHK Apartment", address: "Tower C, Flat 401, Action Area III, New Town, Kolkata — 700135", sqft: "1,450", carpet: "1,100", floor: "4th / 14", facing: "East", age: "Ready to Move", legal: "Clear", verified: true, score: 88,
    timeline: [
      { date: "Nov 2022 — Present", event: "Dr. S. Mukherjee", detail: "Purchased from secondary market · Doc No. KOL/2022/990" },
      { date: "2016 – 2022", event: "Mr. Rajat Banerjee", detail: "Initial investor · Acquired from DLF" }
    ]
  },
  "Lodha Bella Vita 3BHK": {
    price: "₹2.1 Cr", location: "Pune, Maharashtra", type: "3 BHK Flat", address: "Wing A, Lodha Bella Vita, NIBM Road, Pune — 411048", sqft: "1,350", carpet: "1,050", floor: "10th / 24", facing: "North", age: "2 years", legal: "Clear", verified: true, score: 92,
    timeline: [
      { date: "July 2022 — Present", event: "Ms. Aarti Desai", detail: "Registered Sale Deed · PMC Approved" },
      { date: "2018 – 2022", event: "Lodha Group", detail: "Project launch and Phase 1 completion" }
    ]
  },
  "Godrej Park 2BHK": {
    price: "₹85 L", location: "Noida Sector 150, UP", type: "2 BHK Apartment", address: "Building 3, Godrej Park, Sector 150, Noida — 201310", sqft: "1,150", carpet: "890", floor: "5th / 18", facing: "East", age: "New", legal: "Clear", verified: true, score: 89,
    timeline: [
      { date: "Jan 2024 — Present", event: "Mr. Vivek Sharma", detail: "Fresh possession · Doc No. NOIDA/2024/761" },
      { date: "2020 – 2024", event: "Godrej Properties", detail: "Land acquisition, RERA clearance, and construction" }
    ]
  }
};

function viewProperty(name) {
  const data = propertyData[name];
  if (!data) {
    // If not in our predefined list, we show a generic profile for the new property
    document.getElementById('profile-name').innerText = name;
    document.getElementById('profile-loc-meta').innerText = "Newly Added Property";
    document.getElementById('profile-address').innerText = "Address verification in progress...";
    document.getElementById('profile-price').innerText = "Price Pending";
    document.getElementById('profile-verified-badge').style.display = 'none';
    document.getElementById('profile-score-val').innerText = "--";
    document.getElementById('prof-type').innerText = "-";
    document.getElementById('prof-sqft').innerText = "-";
    document.getElementById('prof-carpet').innerText = "-";
    document.getElementById('prof-floor').innerText = "-";
    document.getElementById('prof-facing').innerText = "-";
    document.getElementById('prof-age').innerText = "-";
    document.getElementById('prof-legal').innerText = "Pending";
    document.getElementById('prof-legal').style.color = "var(--accent-amber)";
  } else {
    document.getElementById('profile-name').innerText = name;
    document.getElementById('profile-loc-meta').innerText = `${data.location} / ${data.type}`;
    document.getElementById('profile-address').innerText = data.address;
    document.getElementById('profile-price').innerText = data.price;
    document.getElementById('profile-verified-badge').style.display = data.verified ? 'inline-block' : 'none';
    document.getElementById('profile-score-val').innerText = data.score;
    document.getElementById('prof-type').innerText = data.type || "-";
    document.getElementById('prof-sqft').innerText = data.sqft && data.sqft !== "-" ? data.sqft + " sqft" : "-";
    document.getElementById('prof-carpet').innerText = data.carpet && data.carpet !== "-" ? data.carpet + " sqft" : "-";
    document.getElementById('prof-floor').innerText = data.floor && data.floor !== "-" ? data.floor : "-";
    document.getElementById('prof-facing').innerText = data.facing && data.facing !== "-" ? data.facing : "-";
    document.getElementById('prof-age').innerText = data.age && data.age !== "-" ? data.age : "-";
    document.getElementById('prof-legal').innerText = data.legal || "Clear";
    if (data.legal === 'Clear') {
      document.getElementById('prof-legal').style.color = "var(--accent-green)";
    } else {
      document.getElementById('prof-legal').style.color = "var(--accent-amber)";
    }
  }

  // Render timeline dynamically
  const tlEl = document.getElementById('prof-timeline');
  if (tlEl) {
    if (data && data.timeline && data.timeline.length > 0) {
      tlEl.innerHTML = data.timeline.map(t => `
        <div class="tl-item">
          <div class="tl-date">${t.date}</div>
          <div class="tl-event">${t.event}</div>
          <div class="tl-detail">${t.detail}</div>
        </div>
      `).join('');
    } else {
      tlEl.innerHTML = `
        <div class="tl-item">
          <div class="tl-date">Recently Added</div>
          <div class="tl-event">Current Owner</div>
          <div class="tl-detail">Records are currently actively being verified...</div>
        </div>
      `;
    }
  }

  showPage('profile');
}

function showPage(id, pushState = true) {
  const restrictedPages = ['search', 'profile', 'construct', 'dashboard', 'add-property', 'payment', 'verify'];
  if (!loggedInUser && restrictedPages.includes(id)) {
    id = 'login'; // Redirect to login if trying to navigate to a restricted page without being logged in
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + id);
  if (page) {
    page.classList.add('active');
    window.scrollTo(0, 0);
    if (id === 'verify') initVerificationPage();
  }

  // Update navbar active state
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
    const onclickAttr = link.getAttribute('onclick');
    if (onclickAttr && onclickAttr.includes(`showPage('${id}')`)) {
      link.classList.add('active');
    }
  });

  // Initialize Leaflet Map
  if (id === 'search' && !window.mapInit) {
    window.mapInit = true;
    setTimeout(() => {
      window.createLeafletIcon = (color) => L.divIcon({
        className: 'custom-pin',
        html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" width="24" height="32" style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3));"><path fill="${color}" d="M172.3 501.7C27 291 0 269.4 0 192 0 86 86 0 192 0s192 86 192 192c0 77.4-27 99-172.3 309.7-9.5 13.8-29.9 13.8-39.5 0zM192 272c44.2 0 80-35.8 80-80s-35.8-80-80-80-80 35.8-80 80 35.8 80 80 80z"/></svg>`,
        iconSize: [24, 32],
        iconAnchor: [12, 32],
        popupAnchor: [0, -32]
      });

      const map = L.map('property-map').setView([20.5937, 78.9629], 5);
      window.propertyMapContext = map;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
      }).addTo(map);

      const iconBlue = window.createLeafletIcon('#1d6fd4'); // Verified (Blue)
      const iconYellow = window.createLeafletIcon('#f59e0b'); // Under Const (Yellow)
      const iconRed = window.createLeafletIcon('#ef4444'); // Flagged (Red)

      // Add pins
      L.marker([12.9716, 77.5946], { icon: iconBlue }).addTo(map).bindPopup('<b>Bengaluru</b><br>₹1.85 Cr');
      L.marker([13.0827, 80.2707], { icon: iconBlue }).addTo(map).bindPopup('<b>Chennai</b><br>₹94 L');
      L.marker([13.2550, 77.7010], { icon: iconYellow }).addTo(map).bindPopup('<b>Devanahalli, Bengaluru</b><br>₹3.2 Cr');
      L.marker([17.3850, 78.4867], { icon: iconBlue }).addTo(map).bindPopup('<b>Hyderabad</b><br>₹45 L');
      L.marker([22.5726, 88.3639], { icon: iconBlue }).addTo(map).bindPopup('<b>Kolkata</b><br>₹1.2 Cr');
      L.marker([28.4595, 77.0266], { icon: iconRed }).addTo(map).bindPopup('<b>Gurugram</b><br>₹2.75 Cr');
      L.marker([18.5204, 73.8567], { icon: iconBlue }).addTo(map).bindPopup('<b>Pune</b><br>₹2.1 Cr');
      L.marker([28.5355, 77.3910], { icon: iconBlue }).addTo(map).bindPopup('<b>Noida</b><br>₹85 L');

      // Load custom properties onto map
      const savedProps = JSON.parse(localStorage.getItem('bl_custom_props') || '[]');
      savedProps.forEach(prop => {
        if (prop.coords) {
          const customColor = prop.status === 'Verified' ? '#1d6fd4' : '#ef4444';
          L.marker([prop.coords.lat, prop.coords.lng], { icon: window.createLeafletIcon(customColor) }).addTo(map).bindPopup(`<b>${prop.name}</b><br>${prop.price}`);
        }
      });
    }, 100);
  }

  // Initialize Picker Map for adding properties
  if (id === 'add-property' && !window.pickerMapInit) {
    window.pickerMapInit = true;
    setTimeout(() => {
      const pickerMap = L.map('picker-map').setView([20.5937, 78.9629], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(pickerMap);

      let currentMarker = null;
      pickerMap.on('click', function (e) {
        if (currentMarker) pickerMap.removeLayer(currentMarker);
        currentMarker = L.marker(e.latlng).addTo(pickerMap);
        window.newPropertyCoords = e.latlng;
        document.getElementById('add-prop-loc').value = "Fetching address...";
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${e.latlng.lat}&lon=${e.latlng.lng}`)
          .then(res => res.json())
          .then(data => {
            document.getElementById('add-prop-loc').value = data.display_name || `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
          })
          .catch(err => {
            document.getElementById('add-prop-loc').value = `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
          });
      });
    }, 100);
  }

  // Hook into browser history for native Back button support
  if (pushState) {
    history.pushState({ pageId: id }, "", "#" + id);
  }

  // Show global back button only on deep-dive inner pages
  const innerPages = ['profile', 'info', 'add-property'];
  const backBtn = document.getElementById('global-back-btn');
  if (backBtn) {
    backBtn.style.display = innerPages.includes(id) ? 'flex' : 'none';
  }

  // Show/hide footer & nav
  const hideFooter = ['login', 'signup'];
  document.getElementById('siteFooter').style.display = hideFooter.includes(id) ? 'none' : '';
}

// Listen for browser Back/Forward navigation
window.addEventListener('popstate', (event) => {
  if (event.state && event.state.pageId) {
    showPage(event.state.pageId, false);
  } else {
    // If no state, try to check hash or default to home
    const hash = window.location.hash.substring(1);
    showPage(hash ? hash : 'home', false);
  }
});

function switchRole(el, role) {
  document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  ['buyer', 'builder', 'agent'].forEach(r => {
    const el2 = document.getElementById('dash-' + r);
    if (el2) el2.style.display = r === role ? 'block' : 'none';
  });
  if (role === 'builder' && !window.builderChartInit) {
    window.builderChartInit = true;
    setTimeout(initBuilderChart, 100);
  }
}

function selectRole(el) {
  el.classList.toggle('selected');
  // Ensure at least one role is checked
  if (document.querySelectorAll('.role-option.selected').length === 0) {
    el.classList.add('selected');
  }
}

function scrollToAlerts() {
  const alertsSection = document.getElementById('recent-notifications-section');
  if (alertsSection) {
    alertsSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    alertsSection.style.transition = 'background-color 0.5s ease-out';
    alertsSection.style.backgroundColor = 'rgba(29, 111, 212, 0.15)';
    setTimeout(() => alertsSection.style.backgroundColor = '', 1000);
  }
}

function handlePricing(plan, price) {
  pendingPlan = { name: plan, price: price };
  if (loggedInUser) {
    document.getElementById('payment-plan-desc').innerText = "Completing purchase for " + plan + " Plan";
    document.getElementById('payment-total').innerText = price;
    showPage('payment');
  } else {
    alert("Please log in to continue with the " + plan + " plan.");
    showPage('login');
  }
}

async function confirmPayment() {
  if (!pendingPlan) {
    alert("No plan selected!");
    return;
  }

  const backendUrl = '/api';

  try {
    // 1. Hit our Serverless backend to create a Razorpay Order
    const response = await fetch(`${backendUrl}/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 100 }) // Testing amount: 1 INR (100 paise) as requested
    });

    if (!response.ok) {
      throw new Error("Failed to create Razorpay Order. Are you sure you deployed it correctly?");
    }

    const data = await response.json();

    // 2. Initialize the official Razorpay Checkout SDK
    const options = {
      key: data.key_id,
      amount: 100, // Important: Always match the amount here with the server order!
      currency: "INR",
      name: "BuildLedger",
      description: "Upgrade to " + pendingPlan.name + " Plan",
      order_id: data.order_id,
      handler: async function (paymentResponse) {
        // 3. On success, verify the transaction with our serverless function
        try {
          const verifyResponse = await fetch(`${backendUrl}/verify-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_signature: paymentResponse.razorpay_signature
            })
          });

          const verifyData = await verifyResponse.json();
          if (verifyData.success) {
            alert(`Payment Verified Successfully! Welcome to the ${pendingPlan.name} Plan.`);
            pendingPlan = null;
            showPage('dashboard');
          } else {
            alert("Payment signature verification failed! Please contact support.");
          }
        } catch (verr) {
          alert("Error verifying payment with server: " + verr.message);
        }
      },
      prefill: {
        name: loggedInUser || "BuildLedger Dev",
        email: "admin@buildledger.com"
      },
      theme: { color: "#1557b0" }
    };

    const rzp = new window.Razorpay(options);

    // Listen for payment UX failures
    rzp.on('payment.failed', function (failedResponse) {
      alert("Payment Failed! Reason: " + failedResponse.error.description);
    });

    // Open the checkout modal
    rzp.open();

  } catch (err) {
    alert("Error initializing payment checkout: " + err.message);
  }
}

function submitNewProperty() {
  const name = document.getElementById('add-prop-name').value;
  const priceNum = document.getElementById('add-prop-price-num').value.trim();
  const priceUnit = document.getElementById('add-prop-price-unit').value;
  const loc = document.getElementById('add-prop-loc').value;
  const type = document.getElementById('add-prop-type').value;

  if (!name.trim()) {
    alert("Please enter a property name.");
    return;
  }

  if (!priceNum || isNaN(priceNum)) {
    alert("Please enter a valid numerical price.");
    return;
  }

  const price = `₹${priceNum} ${priceUnit}`;

  if (!window.newPropertyCoords || !loc) {
    alert("Please click on the interactive map to accurately select the property coordinates.");
    return;
  }

  // Generate a random Verified or Flagged status for user implementation
  const isVerified = Math.random() > 0.5;
  const generatedStatus = isVerified ? 'Verified' : 'Flagged';

  const propObj = {
    name: name,
    price: price,
    location: loc,
    coords: window.newPropertyCoords,
    type: type,
    status: generatedStatus,
    verified: isVerified,
    score: isVerified ? 92 : 35,
    address: loc,
    sqft: "-"
  };

  // Add to local propertyData
  propertyData[name] = {
    price: price,
    location: loc,
    type: type,
    address: propObj.address,
    sqft: propObj.sqft,
    verified: propObj.verified,
    score: propObj.score,
    carpet: "-", floor: "-", facing: "-", age: "New", legal: isVerified ? "Clear" : "Pending"
  };

  // Persist new property
  const savedProps = JSON.parse(localStorage.getItem('bl_custom_props') || '[]');
  savedProps.push(propObj);
  localStorage.setItem('bl_custom_props', JSON.stringify(savedProps));

  renderCustomProperty(propObj);

  // Dynamically attach to main map if globally loaded
  if (window.propertyMapContext) {
    const iconColor = propObj.status === 'Verified' ? '#1d6fd4' : '#ef4444';
    L.marker([propObj.coords.lat, propObj.coords.lng], { icon: window.createLeafletIcon(iconColor) })
      .addTo(window.propertyMapContext)
      .bindPopup(`<b>${propObj.name}</b><br>${propObj.price}`);
  }

  // Clear inputs
  document.getElementById('add-prop-name').value = '';
  document.getElementById('add-prop-price-num').value = '';
  document.getElementById('add-prop-loc').value = '';
  window.newPropertyCoords = null;
  alert(`Property successfully submitted! Automatic review assigned the status: ${generatedStatus}`);

  // Refresh search grid so it reflects immediately if it was assigned "Verified"
  refreshSearchGrid();
}

function renderCustomProperty(prop) {
  // Inject into Recent list
  const recentTbody = document.getElementById('recently-added-tbody');
  if (recentTbody && recentTbody.innerHTML.includes('No properties added yet')) {
    recentTbody.innerHTML = '';
  }
  const recentRow = document.createElement('tr');
  recentRow.innerHTML = `
    <td><div style="font-weight:500;">${prop.name}</div><div style="font-size:.7rem;color:var(--gray-500);">${prop.type}</div></td>
    <td>${prop.location}</td>
    <td>${prop.price || '-'}</td>
    <td><span class="status-pill sp-pending">${prop.status}</span></td>
  `;
  if (recentTbody) recentTbody.insertBefore(recentRow, recentTbody.firstChild);

  // Inject into Dashboard tables
  document.querySelectorAll('.admin-table tbody').forEach(tbody => {
    if (tbody.id !== 'recently-added-tbody') {
      const newRow = document.createElement('tr');
      newRow.innerHTML = `
         <td>${prop.name}</td>
         <td>${prop.price || '-'}</td>
         <td><span class="status-pill sp-pending">${prop.status}</span></td>
         <td><button style="font-size:.75rem;color:var(--blue-600);background:none;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;" onclick="viewProperty('${prop.name}')">View →</button></td>
       `;
      tbody.insertBefore(newRow, tbody.firstChild);
    }
  });
}

// Global Load logic
window.addEventListener('load', () => {
  // Restore session
  const storedUser = localStorage.getItem('bl_user');
  if (storedUser) {
    loggedInUser = storedUser;
    loggedInRoles = JSON.parse(localStorage.getItem('bl_roles') || '["buyer"]');
    updateUserUI();
  }

  // Restore custom properties
  const savedProps = JSON.parse(localStorage.getItem('bl_custom_props') || '[]');
  savedProps.forEach(p => {
    propertyData[p.name] = {
      price: p.price,
      location: p.location,
      type: p.type,
      address: p.address || "Verification in progress...",
      sqft: p.sqft || "-",
      verified: p.verified || false,
      score: p.score || 0,
      carpet: p.carpet || "-", floor: p.floor || "-", facing: p.facing || "-", age: p.age || "New", legal: p.legal || (p.verified ? "Clear" : "Pending")
    };
    renderCustomProperty(p);
  });

  // Inject verified custom properties into search page
  refreshSearchGrid();

  // Value history chart
  const vc = document.getElementById('valueChart');
  if (vc) {
    new Chart(vc, {
      type: 'line',
      data: {
        labels: ['2018', '2019', '2020', '2021', '2022', '2023', '2024'],
        datasets: [{
          label: 'Property Value (₹ Cr)',
          data: [0.85, 0.95, 0.92, 1.1, 1.35, 1.6, 1.85],
          borderColor: '#1d6fd4',
          backgroundColor: 'rgba(29,111,212,.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#1d6fd4',
          pointRadius: 4
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { callback: v => '₹' + v + 'Cr', font: { size: 11 } }, grid: { color: '#f0f0f4' } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // Construction chart
  const cc = document.getElementById('constructChart');
  if (cc) {
    new Chart(cc, {
      type: 'bar',
      data: {
        labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'],
        datasets: [{
          label: 'Activity Score',
          data: [72, 85, 68, 90, 78, 88],
          backgroundColor: '#1d6fd4',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { max: 100, ticks: { font: { size: 11 } }, grid: { color: '#f0f0f4' } },
          x: { grid: { display: false } }
        }
      }
    });
  }
});

function initBuilderChart() {
  const bc = document.getElementById('builderChart');
  if (bc && !bc._chartInitialized) {
    bc._chartInitialized = true;
    new Chart(bc, {
      type: 'doughnut',
      data: {
        labels: ['Sold', 'Booked', 'Available'],
        datasets: [{
          data: [65, 22, 13],
          backgroundColor: ['#10b981', '#1d6fd4', '#e5e7eb'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 16 } }
        },
        cutout: '65%'
      }
    });
  }
}

// Filter chips
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
  });
});

function initVerificationPage() {
  const savedProps = JSON.parse(localStorage.getItem('bl_custom_props') || '[]');
  const listContainer = document.getElementById('verify-properties-list');
  const adminTbody = document.getElementById('verify-admin-tbody');

  if (!listContainer || !adminTbody) return;

  listContainer.innerHTML = '';
  adminTbody.innerHTML = '';

  if (savedProps.length === 0) {
    listContainer.innerHTML = '<p>No properties available. Go to Dashboard -> Add Property to add one.</p>';
    adminTbody.innerHTML = '<tr><td colspan="3">No properties to verify.</td></tr>';
    return;
  }

  savedProps.forEach((prop, index) => {
    // User View
    const card = document.createElement('div');
    card.style.cssText = 'background: var(--bg-card); border: 1px solid var(--border-light); border-radius: var(--radius-xl); padding: 1.5rem;';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; margin-bottom:1rem; flex-wrap:wrap;">
        <div>
          <h3 style="margin-bottom:0.25rem;">${prop.name}</h3>
          <div style="font-size:0.85rem; color:var(--text-sec);">${prop.location}</div>
        </div>
        <div>
          <span class="status-pill sp-${prop.status === 'Verified' ? 'verified' : (prop.status === 'Rejected' ? 'flagged' : 'pending')}" id="user-status-${index}">
            ${prop.status}
          </span>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; border-top: 1px solid var(--border-light); padding-top: 1rem;">
        <div>
          <label style="font-size:0.8rem; font-weight:600;">Sale Deed / Title Document</label>
          <input type="file" style="display:block; margin-top:0.5rem; font-size:0.8rem;">
        </div>
        <div>
          <label style="font-size:0.8rem; font-weight:600;">Encumbrance Certificate (EC)</label>
          <input type="file" style="display:block; margin-top:0.5rem; font-size:0.8rem;">
        </div>
        <div>
           <button class="btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem; margin-top:1.25rem;" onclick="handleDocUpload('${prop.name}')">Upload Documents</button>
        </div>
      </div>
    `;
    listContainer.appendChild(card);

    // Admin View
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${prop.name} <div style="font-size:0.75rem; color:var(--text-sec);">State: <span id="admin-status-${index}">${prop.status}</span></div></td>
      <td>${prop.location}</td>
      <td>
        <button style="background:var(--accent-green); color:white; border:none; padding:0.35rem 0.75rem; border-radius:var(--radius-sm); cursor:pointer; font-size:0.75rem; font-family:'DM Sans', sans-serif;" onclick="adminResolveVerification('${prop.name}', 'Verified')">Approve</button>
        <button style="background:var(--accent-red); color:white; border:none; padding:0.35rem 0.75rem; border-radius:var(--radius-sm); cursor:pointer; font-size:0.75rem; margin-left:0.5rem; font-family:'DM Sans', sans-serif;" onclick="adminResolveVerification('${prop.name}', 'Rejected')">Reject</button>
      </td>
    `;
    adminTbody.appendChild(row);
  });
}

function adminToggleMode() {
  const isChecked = document.getElementById('admin-mode-toggle').checked;
  const userView = document.getElementById('verify-user-view');
  const adminView = document.getElementById('verify-admin-view');
  if (isChecked) {
    userView.style.display = 'none';
    adminView.style.display = 'block';
  } else {
    userView.style.display = 'block';
    adminView.style.display = 'none';
  }
}

function handleDocUpload(propertyName) {
  alert('Documents uploaded successfully for ' + propertyName + '. They are now awaiting verification.');
}

function adminResolveVerification(propertyName, status) {
  let savedProps = JSON.parse(localStorage.getItem('bl_custom_props') || '[]');
  const propIndex = savedProps.findIndex(p => p.name === propertyName);

  if (propIndex !== -1) {
    savedProps[propIndex].status = status;
    savedProps[propIndex].verified = status === 'Verified';
    localStorage.setItem('bl_custom_props', JSON.stringify(savedProps));

    if (propertyData[propertyName]) {
      propertyData[propertyName].status = status;
      propertyData[propertyName].verified = status === 'Verified';
    }

    alert(propertyName + ' marked as ' + status);
    initVerificationPage();
    refreshSearchGrid(); // Trigger visual injection into the Search page dynamically

    // Refresh the custom properties in tables
    document.querySelectorAll('.admin-table tbody').forEach(tbody => {
      // Re-render handled natively if user switches views, but let's do a simple reload of dashboard if needed
    });
  }
}

function requestFullReport() {
  const propName = document.getElementById('profile-name').innerText;

  if (typeof emailjs === 'undefined') {
    alert("EmailJS SDK failed to load. Please check your internet connection.");
    return;
  }

  const btn = document.getElementById('btn-get-report');
  if (btn) {
    btn.innerText = "Sending Request...";
    btn.disabled = true;
    btn.style.opacity = "0.7";
  }

  // Configuration with the user-provided Service ID
  const PUBLIC_KEY = "ARwSTbmNoJ32DYGXQ"; // Find this under Account -> API Keys
  const SERVICE_ID = "service_vkrdwpc";
  const TEMPLATE_ID = "template_3s6gxth"; // This looks correct!

  emailjs.init(PUBLIC_KEY);

  const templateParams = {
    to_name: loggedInUser || 'User',
    property_name: propName,
    message: 'Your requested verification report for ' + propName + ' is being processed. It will be attached shortly.',
    reply_to: 'report@buildledger.com'
  };

  emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams)
    .then(function (response) {
      console.log('SUCCESS!', response.status, response.text);
      if (btn) {
        btn.innerText = "Request Sent ✓";
        btn.style.background = "var(--accent-green)";
        btn.style.opacity = "1";
        setTimeout(() => {
          btn.innerText = "Request Full Report";
          btn.disabled = false;
          btn.style.background = "var(--blue-600)";
        }, 3000);
      } else {
        alert('Full property verification report request has been successfully sent via Email!');
      }
    }, function (error) {
      console.log('FAILED...', error);
      if (btn) {
        btn.innerText = "Request Full Report";
        btn.disabled = false;
        btn.style.opacity = "1";
      }
      alert('Email delivery failed because EmailJS credentials are not entirely set. Ensure you have updated YOUR_PUBLIC_KEY and YOUR_TEMPLATE_ID in script.js to match the account that owns service_vkrdwpc.\n\nError details: ' + (error.text || error.message || JSON.stringify(error)));
    });
}

function refreshSearchGrid() {
  const grid = document.querySelector('.prop-grid');
  if (!grid) return;

  // Clear previously injected custom cards
  const customCards = grid.querySelectorAll('.custom-added-prop');
  customCards.forEach(c => c.remove());

  // Re-inject verified
  const savedProps = JSON.parse(localStorage.getItem('bl_custom_props') || '[]');
  savedProps.forEach(prop => {
    if (prop.status === 'Verified') {
      const card = document.createElement('div');
      card.className = 'prop-card custom-added-prop';
      card.setAttribute('onclick', `viewProperty('${prop.name}')`);
      
      let img = "images/open_plots.png";
      const typ = (prop.type || "").toLowerCase();
      if(typ.includes('apartment') || typ.includes('flat')) img = "images/apartments.png";
      else if(typ.includes('villa')) img = "images/villas.png";
      else if(typ.includes('commercial')) img = "images/commercial.png";

      card.innerHTML = `
        <div class="prop-card-img" style="background:linear-gradient(to top, rgba(0,0,0,0.8), transparent), url('${img}') center/cover;">
          <div class="prop-verified-badge">✓ Verified</div>
          <div class="prop-card-price">${prop.price}</div>
        </div>
        <div class="prop-card-body">
          <div class="prop-card-title">${prop.type} — ${prop.name}</div>
          <div class="prop-card-loc">📍 ${prop.location}</div>
          <div class="prop-card-tags">
            <span class="prop-tag">Custom Addition</span>
            <span class="prop-tag">Clear Title</span>
          </div>
        </div>
      `;
      grid.appendChild(card);
    }
  });

  // Re-run any active search filters so it parses the new cards
  performSearch();
}

