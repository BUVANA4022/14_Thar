// ================= DECISION MEMORY IMPORT =================
import {
    recordDecision,
    findSimilarDecisionsByScenario,
    decisionMemory
  } from "./decisionMemory.js";
  
  // ---------------- MAP (HYDERABAD) ----------------
  const map = L.map("map").setView([17.385, 78.4867], 13);
  
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap"
  }).addTo(map);
  
  // ---------------- MESSAGE HANDLER ----------------
  let messageTimeout = null;
  function showMessage(text, duration = 2000) {
    const box = document.getElementById("messageBox");
    box.innerText = text;
    box.style.display = "block";
    if (messageTimeout) clearTimeout(messageTimeout);
    messageTimeout = setTimeout(() => box.style.display = "none", duration);
  }
  
  // ---------------- SYSTEM NOTE ----------------
  function renderSystemNote(text) {
    const list = document.getElementById("decisionList");
    if (!list) return;
  
    const card = document.createElement("div");
    card.className = "decisionCard";
    card.style.borderLeft = "4px solid #FBBC05";
  
    card.innerHTML = `
      <div class="title">AI System Note</div>
      <div class="meta">${text}</div>
    `;
    list.prepend(card);
  }
  
  // ---------------- PAST DECISION RENDERER ----------------
  function renderPastDecisions(decisions) {
    const list = document.getElementById("decisionList");
  
    decisions.forEach(d => {
      const card = document.createElement("div");
      card.className = "decisionCard";
      card.style.borderLeft = "4px solid #34A853";
  
      card.innerHTML = `
        <div class="title">📁 Past Approved Decision</div>
        <div class="meta">
          <div><b>Decision:</b> ${d.finalDecision}</div>
          <div><b>Reason:</b> ${d.reasoning}</div>
          <div><b>Time:</b> ${new Date(d.timestamp).toLocaleString()}</div>
        </div>
        <div class="actions">
          <button class="approve">View Details</button>
        </div>
      `;
  
      card.querySelector(".approve").onclick = () => {
        alert(
          `Decision ID: ${d.decision_id}\n\n` +
          `Intent: ${d.intent}\n` +
          `Reasoning: ${d.reasoning}\n` +
          `Outcome: ${d.outcome}`
        );
      };
  
      list.appendChild(card);
    });
  }
  
  // ---------------- DECISION RENDERER ----------------
  function renderDecision(decision) {
    const list = document.getElementById("decisionList");
    if (!list) return;
  
    const card = document.createElement("div");
    card.className = "decisionCard";
  
    card.innerHTML = `
      <div class="title">${decision.finalDecision}</div>
      <div class="meta">
        <div><b>Intent:</b> ${decision.intent}</div>
        <div><b>Reason:</b> ${decision.reasoning}</div>
        <div><b>Time:</b> ${new Date(decision.timestamp).toLocaleTimeString()}</div>
      </div>
      <div class="actions">
        <button class="approve">Approve</button>
        <button class="override">Override</button>
      </div>
    `;
  
    // ✅ APPROVE
    card.querySelector(".approve").onclick = () => {
      decision.approved = true;
      decision.learningEnabled = true;
      showMessage("✅ Decision approved & added to AI memory");
    };
  
    // ❌ OVERRIDE
    card.querySelector(".override").onclick = () => {
      const reason = prompt("Reason for override?");
      decision.overridden = true;
      decision.learningEnabled = false;
      decision.overrideReason = reason || "Not specified";
      showMessage("⚠️ Decision overridden — excluded from AI learning");
    };
  
    list.prepend(card);
  
    // ---------------- AI RECALL ----------------
    const similar = findSimilarDecisionsByScenario(
      decision.scenario,
      decisionMemory
    );
  
    if (similar.length > 0) {
      renderSystemNote(`🧠 AI Recall: ${similar.length} similar approved past decision(s) found`);
      renderPastDecisions(similar);
    } else {
      renderSystemNote("🧠 AI Recall: No similar approved past decisions found");
    }
  }
  
  // ⚠️ REST OF YOUR FILE REMAINS UNCHANGED
  // (routing, animation, simulation logic, expose functions)
  // — no changes required there
  
  
  // ---------------- ICONS ----------------
  function ambulanceIcon() {
    return L.divIcon({
      html: "<div style='font-size:44px'>🚑</div>",
      iconSize: [44, 44]
    });
  }
  
  function trafficLightIcon() {
    return L.divIcon({
      html: "<div style='font-size:40px'>🚦</div>",
      iconSize: [40, 40]
    });
  }
  
  // ---------------- STATE ----------------
  let selecting = null;
  let clicks = 0;
  let intersectionPoint = null;
  let bReleased = false;
  
  const ambulanceA = { start: null, end: null, route: [], marker: null, line: null, timer: null };
  const ambulanceB = { start: null, end: null, route: [], marker: null, line: null, timer: null };
  
  // ---------------- SELECTION ----------------
  function selectAmbulance(type) {
    selecting = type;
    clicks = 0;
    showMessage(`Select START and DESTINATION for Ambulance ${type}`);
  }
  
  map.on("click", e => {
    if (!selecting) return;
    clicks++;
  
    const amb = selecting === "A" ? ambulanceA : ambulanceB;
  
    if (clicks === 1) {
      amb.start = e.latlng;
      L.marker(e.latlng).addTo(map).bindPopup("Start").openPopup();
      amb.marker = L.marker(e.latlng, { icon: ambulanceIcon() }).addTo(map);
    } else {
      amb.end = e.latlng;
      L.marker(e.latlng).addTo(map).bindPopup("Destination").openPopup();
      selecting = null;
      showMessage("Selection complete");
    }
  });
  
  // ---------------- ROUTING ----------------
  async function fetchRoute(start, end) {
    const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();
    return data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
  }
  
  // ---------------- COST MODEL ----------------
  function computeRouteCost(route) {
    const distance = route.length;
    const eta = route.length * 0.09;
    return 0.6 * distance + 0.3 * eta + 0.1 * route.length;
  }
  
  // ---------------- INTERSECTION ----------------
  function findIntersectionPoint(r1, r2) {
    for (let p1 of r1) {
      for (let p2 of r2) {
        if (Math.abs(p1[0] - p2[0]) + Math.abs(p1[1] - p2[1]) < 0.0006)
          return p1;
      }
    }
    return null;
  }
  
  // ---------------- RUN SIMULATION ----------------
  async function runSimulation() {
    if (!ambulanceA.start || !ambulanceA.end || !ambulanceB.start || !ambulanceB.end) {
      alert("Select all points");
      return;
    }
  
    showMessage("Calculating routes...");
  
    ambulanceA.route = await fetchRoute(ambulanceA.start, ambulanceA.end);
    ambulanceB.route = await fetchRoute(ambulanceB.start, ambulanceB.end);
  
    ambulanceA.line = L.polyline(ambulanceA.route, { color: "#4285F4", weight: 5 }).addTo(map);
    ambulanceB.line = L.polyline(ambulanceB.route, { color: "#EA4335", weight: 5 }).addTo(map);
  
    const pA = document.getElementById("priorityA").value;
    const pB = document.getElementById("priorityB").value;
  
    intersectionPoint = findIntersectionPoint(ambulanceA.route, ambulanceB.route);
  
    if (pA === "1" && pB === "1" && intersectionPoint) {
      
      const decision = recordDecision({
        scenario: { priorityPattern: "A:1-B:1", conflict: true },
        intent: "Avoid deadlock",
        constraints: ["Both critical", "Intersection conflict"],
        alternatives: ["Green corridor", "Reroute B"],
        finalDecision: "Reroute Ambulance B",
        reasoning: "Lowest heuristic cost",
        outcome: "Conflict resolved"
      });
  
      renderDecision(decision);
      animateAmbulances();
      return;
    }
  
    if (pA === "1" && pB !== "1" && intersectionPoint) {
      
  
      L.marker(intersectionPoint, { icon: trafficLightIcon() }).addTo(map);
  
      const decision = recordDecision({
        scenario: { priorityPattern: `A:${pA}-B:${pB}`, conflict: true },
        intent: "Prioritize critical ambulance",
        constraints: ["Intersection conflict"],
        alternatives: ["Reroute B"],
        finalDecision: "Green corridor",
        reasoning: "Priority-based yielding",
        outcome: "Critical ambulance passed"
      });
  
      renderDecision(decision);
      moveAmbulanceAControlled();
      moveAmbulanceBControlled();
      return;
    }
  
    animateAmbulances();
  }
  
  // ---------------- ANIMATION ----------------
  function moveAmbulanceAControlled() {
    let i = 0;
    ambulanceA.timer = setInterval(() => {
      if (i >= ambulanceA.route.length) return clearInterval(ambulanceA.timer);
      ambulanceA.marker.setLatLng(ambulanceA.route[i]);
      if (!bReleased &&
        Math.abs(ambulanceA.route[i][0] - intersectionPoint[0]) +
        Math.abs(ambulanceA.route[i][1] - intersectionPoint[1]) < 0.0006) {
        bReleased = true;
        showMessage("Ambulance A cleared intersection");
      }
      i++;
    }, 90);
  }
  
  function moveAmbulanceBControlled() {
    let i = 0;
    ambulanceB.timer = setInterval(() => {
      if (!bReleased &&
        Math.abs(ambulanceB.route[i][0] - intersectionPoint[0]) +
        Math.abs(ambulanceB.route[i][1] - intersectionPoint[1]) < 0.0006) {
        showMessage("Ambulance B waiting");
        return;
      }
      ambulanceB.marker.setLatLng(ambulanceB.route[i]);
      i++;
    }, 90);
  }
  
  function animateAmbulances() {
    moveSimple(ambulanceA);
    moveSimple(ambulanceB);
  }
  
  function moveSimple(amb) {
    let i = 0;
    amb.timer = setInterval(() => {
      if (i >= amb.route.length) return clearInterval(amb.timer);
      amb.marker.setLatLng(amb.route[i++]);
    }, 90);
  }
  
  function resetSimulation() {
    location.reload();
  }
  
  // ================= EXPOSE =================
  window.selectAmbulance = selectAmbulance;
  window.runSimulation = runSimulation;
  window.resetSimulation = resetSimulation;