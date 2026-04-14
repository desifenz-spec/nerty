document.addEventListener("DOMContentLoaded", () => {
  // Initialize crisp SVG Icons
  lucide.createIcons();

  // ========== UI INTERACTIONS ==========
  const navbar = document.getElementById('navbar');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });

  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
  });

  // ========== CALCULATOR LOGIC ==========
  const products = [
    { id: "tshirt", label: "T-Shirt", icon: "shirt", basePrice: 120 },
    { id: "hoodie", label: "Hoodie", icon: "cloud", basePrice: 350 },
    { id: "sweatshirt", label: "Sweatshirt", icon: "layers", basePrice: 280 },
    { id: "joggers", label: "Joggers", icon: "move", basePrice: 250 }
  ];
  
  const fabricTypes = [
    { id: "cotton", label: "100% Cotton", priceAdd: 0 },
    { id: "cotton-poly", label: "Cotton-Poly", priceAdd: -5 },
    { id: "organic", label: "Organic Cotton", priceAdd: 40 }
  ];
  
  const fabricWeights = [
    { id: "180", label: "180 GSM", priceAdd: 10 },
    { id: "240", label: "240 GSM", priceAdd: 35 },
    { id: "320", label: "320 GSM", priceAdd: 70 }
  ];
  
  const fabricColors = [
    { id: "black", label: "Black", color: "#1a1a1a", priceAdd: 8 },
    { id: "white", label: "White", color: "#FFFFFF", priceAdd: 0 },
    { id: "stone", label: "Stone", color: "#d6d3ce", priceAdd: 5 },
    { id: "custom", label: "Custom Dye", color: "linear-gradient(135deg,#f87171,#818cf8)", priceAdd: 25 }
  ];
  
  const printMethods = [
    { id: "screen", label: "Screen Print", pricePerUnit: 18, setup: 1500 },
    { id: "dtg", label: "DTG Print", pricePerUnit: 35, setup: 0 },
    { id: "embroidery", label: "Embroidery", pricePerUnit: 40, setup: 2000 }
  ];
  
  const fits = ["Regular", "Oversized", "Boxy"];

  let state = { 
    product: "tshirt", fabric: "cotton", weight: "180", color: "black", 
    fit: "Oversized", prints: [], qty: 300 
  };

  const $ = s => document.querySelector(s);
  const fmt = n => "₹" + n.toLocaleString("en-IN");

  function renderProducts() {
    const g = $("#productGrid");
    g.innerHTML = "";
    products.forEach(p => {
      const d = document.createElement("div");
      d.className = "product-card" + (state.product === p.id ? " active" : "");
      d.innerHTML = `<i data-lucide="${p.icon}"></i><span>${p.label}</span>`;
      d.onclick = () => { state.product = p.id; renderProducts(); calc(); lucide.createIcons(); };
      g.appendChild(d);
    });
    lucide.createIcons();
  }

  function renderChips(container, items, key, multi) {
    const g = $(container);
    g.innerHTML = "";
    items.forEach(item => {
      const c = document.createElement("button");
      c.className = "chip";
      const isActive = multi ? state[key].includes(item.id) : state[key] === item.id || state[key] === item;
      if (isActive) c.classList.add("active");
      
      let html = "";
      if (item.color) html += `<span class="swatch" style="background:${item.color}"></span>`;
      html += typeof item === "string" ? item : item.label;
      c.innerHTML = html;
      
      c.onclick = () => {
        if (multi) {
          const id = item.id;
          state[key] = state[key].includes(id) ? state[key].filter(x => x !== id) : [...state[key], id];
        } else {
          state[key] = typeof item === "string" ? item : item.id;
        }
        renderChips(container, items, key, multi);
        if (key === "prints") renderSetupInfo();
        calc();
      };
      g.appendChild(c);
    });
  }

  function renderSetupInfo() {
    const el = $("#setupInfo");
    if (state.prints.length === 0) { el.style.display = "none"; return; }
    const parts = state.prints.map(id => {
      const m = printMethods.find(p => p.id === id);
      return m.setup > 0 ? m.label + ": " + fmt(m.setup) : null;
    }).filter(Boolean);
    
    if(parts.length) {
      el.style.display = "block";
      el.innerHTML = "<strong>One-time Screen/Setup Fees:</strong> " + parts.join(", ");
    } else {
      el.style.display = "none";
    }
  }

  function calc() {
    const p = products.find(x => x.id === state.product);
    const f = fabricTypes.find(x => x.id === state.fabric);
    const w = fabricWeights.find(x => x.id === state.weight);
    const c = fabricColors.find(x => x.id === state.color);
    
    let unit = p.basePrice + f.priceAdd + w.priceAdd + c.priceAdd;
    let totalSetup = 0;
    
    state.prints.forEach(id => {
      const m = printMethods.find(x => x.id === id);
      unit += m.pricePerUnit;
      totalSetup += m.setup;
    });
    
    let disc = 0;
    if (state.qty >= 1000) disc = 0.15;
    else if (state.qty >= 500) disc = 0.10;
    else if (state.qty >= 200) disc = 0.05;
    
    const discUnit = Math.round(unit * (1 - disc));
    const sub = (discUnit * state.qty) + totalSetup;
    const gst = Math.round(sub * 0.05);
    const total = sub + gst;

    $("#summaryRows").innerHTML = [
      row("Base Product", p.label),
      row("Configuration", `${f.label}, ${w.label}`),
      row("Quantity", state.qty.toLocaleString("en-IN") + " pcs")
    ].join("");
    
    let costHtml = row("Est. Unit Cost", fmt(discUnit));
    if (disc > 0) costHtml += `<div class="summary-row"><span class="label">Volume Adj.</span><span class="val green">-${(disc * 100).toFixed(0)}%</span></div>`;
    if (totalSetup > 0) costHtml += row("Setup Fees", fmt(totalSetup));
    
    costHtml += row("Subtotal", fmt(sub)) + row("GST (5%)", fmt(gst));
    $("#costRows").innerHTML = costHtml;
    $("#totalPrice").textContent = fmt(total);
  }

  function row(label, value) {
    return `<div class="summary-row"><span class="label">${label}</span><span class="val">${value}</span></div>`;
  }

  // Init Calculator
  renderProducts();
  renderChips("#fitChips", fits, "fit", false);
  renderChips("#fabricChips", fabricTypes, "fabric", false);
  renderChips("#weightChips", fabricWeights, "weight", false);
  renderChips("#colorChips", fabricColors, "color", false);
  renderChips("#printChips", printMethods, "prints", true);
  calc();

  // Sync Input & Slider
  const qi = $("#qtyInput"), qs = $("#qtySlider");
  function setQty(v) {
    state.qty = Math.max(50, Math.min(10000, v));
    qi.value = state.qty;
    qs.value = Math.min(5000, state.qty);
    calc();
  }
  qi.oninput = () => setQty(parseInt(qi.value) || 50);
  qs.oninput = () => setQty(parseInt(qs.value));

  // Form Submission override
  $("#contactForm").addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.textContent = "Request Sent";
    btn.style.background = "#16a34a";
    btn.style.borderColor = "#16a34a";
    setTimeout(() => {
        btn.textContent = "Submit Request";
        btn.style.background = "var(--text-main)";
        btn.style.borderColor = "var(--text-main)";
        e.target.reset();
    }, 3000);
  });
});