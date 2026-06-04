// HypoGuard - Early Hypoglycemia Detection and Alert System
// Core Application Logic (Upgraded System Architecture)

// ==========================================
// 1. DATABASE & STORAGE LAYER (Mock MongoDB)
// ==========================================

const MOCK_DB_VERSION = "1.1.0";

const defaultSeeds = {
    users: [
        { _id: "u_pat_1", email: "patient@hypoguard.health", password: "patient123", role: "patient", name: "Oliver Vance", createdAt: "2026-05-01T12:00:00Z" },
        { _id: "u_doc_1", email: "doctor@hypoguard.health", password: "doctor123", role: "doctor", name: "Dr. Evelyn Archer", createdAt: "2026-05-01T12:00:00Z" },
        { _id: "u_cg_1", email: "caregiver@hypoguard.health", password: "caregiver123", role: "caregiver", name: "Sarah Jenkins", createdAt: "2026-05-01T12:00:00Z" },
        { _id: "u_adm_1", email: "admin@hypoguard.health", password: "admin123", role: "admin", name: "System Administrator", createdAt: "2026-05-01T12:00:00Z" }
    ],
    doctors: [
        { _id: "d_1", userId: "u_doc_1", name: "Dr. Evelyn Archer", specialty: "Endocrinology", clinic: "Vitals Medical Center" }
    ],
    patients: [
        { 
            _id: "p_1", 
            userId: "u_pat_1", 
            doctorId: "d_1", 
            caregiverId: "cg_1", 
            name: "Oliver Vance", 
            age: 34, 
            gender: "Male", 
            baselineHR: 70, 
            baselineGlucose: 90, 
            emergencyGps: { lat: 40.7128, lng: -74.0060 },
            weight: 70, 
            carbs: 60, 
            activityDuration: 20, 
            lastMealHours: 2
        }
    ],
    caregivers: [
        { _id: "cg_1", userId: "u_cg_1", name: "Sarah Jenkins", phone: "+1 (555) 234-5678", linkedPatientId: "p_1" }
    ],
    sensorData: [],
    predictions: [],
    alerts: [],
    recommendations: [
        { _id: "r_1", patientId: "p_1", doctorId: "d_1", doctorName: "Dr. Evelyn Archer", message: "Decrease insulin dose by 1 unit if nocturnal sweating or GSR changes persist.", timestamp: "2026-06-03T08:15:00Z" },
        { _id: "r_2", patientId: "p_1", doctorId: "d_1", doctorName: "Dr. Evelyn Archer", message: "Consume 15g fast-acting carbohydrates immediately if glucose drops below 75 mg/dL.", timestamp: "2026-06-03T14:30:00Z" }
    ]
};

// Seed historical data if empty
function initDb() {
    if (!localStorage.getItem("hypoguard_db") || localStorage.getItem("hypoguard_db_ver") !== MOCK_DB_VERSION) {
        const sensorData = [];
        const predictions = [];
        const alerts = [];
        const now = new Date();
        
        logSystemEvent("info", "Database uninitialized. Initiating Advanced MongoDB seed generator...");

        for (let i = 30; i >= 0; i--) {
            const timeOffset = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            
            // Simulating daily averages with new variables
            const baseGluc = 80 + Math.sin(i / 2) * 12 + (Math.random() - 0.5) * 8;
            const baseHR = 72 + Math.cos(i / 2) * 5 + (Math.random() - 0.5) * 4;
            const baseTemp = 36.5 + (Math.random() - 0.5) * 0.4;
            const baseGSR = 240 + (Math.random() - 0.5) * 30;
            const baseSpO2 = 98 + (Math.random() - 0.5) * 1;
            const baseTremor = 1.0 + (Math.random() - 0.5) * 0.4;

            const entryTime = timeOffset.toISOString();
            
            sensorData.push({
                _id: `s_hist_${i}`,
                patientId: "p_1",
                heartRate: Math.round(baseHR),
                skinTemperature: parseFloat(baseTemp.toFixed(1)),
                gsr: Math.round(baseGSR),
                spo2: Math.round(baseSpO2 > 100 ? 100 : baseSpO2),
                tremorIndex: parseFloat(baseTremor.toFixed(1)),
                activityLevel: Math.random() > 0.85 ? "Moderate" : "Low",
                glucose: Math.round(baseGluc),
                timestamp: entryTime
            });

            // Simulate occasional moderate hypoglycemia episode in history
            let risk = "Low Risk";
            let conf = 90 + Math.random() * 9;
            if (baseGluc < 70) {
                risk = "Moderate Risk";
                alerts.push({
                    _id: `a_hist_${i}`,
                    patientId: "p_1",
                    patientName: "Oliver Vance",
                    glucose: Math.round(baseGluc),
                    riskLevel: risk,
                    message: `Warning: Possible Hypoglycemia Detected. Current Glucose: ${Math.round(baseGluc)} mg/dL.`,
                    timestamp: entryTime,
                    gps: { lat: 40.7128 + (Math.random() - 0.5) * 0.01, lng: -74.0060 + (Math.random() - 0.5) * 0.01 },
                    status: "resolved"
                });
            }

            predictions.push({
                _id: `pr_hist_${i}`,
                patientId: "p_1",
                timestamp: entryTime,
                glucose: Math.round(baseGluc),
                riskLevel: risk,
                confidence: parseFloat(conf.toFixed(1)),
                probabilities: {
                    normal: baseGluc >= 80 ? 95 : 15,
                    mild: baseGluc < 80 && baseGluc >= 70 ? 70 : 10,
                    moderate: baseGluc < 70 ? 75 : 5,
                    severe: baseGluc < 55 ? 80 : 0
                }
            });
        }

        const db = { ...defaultSeeds, sensorData, predictions, alerts };
        localStorage.setItem("hypoguard_db", JSON.stringify(db));
        localStorage.setItem("hypoguard_db_ver", MOCK_DB_VERSION);
        logSystemEvent("success", "Database seeded. 30-day historical sensor collection instantiated.");
    }
}

// MongoDB driver layer
const db = {
    get: function(collection) {
        const raw = localStorage.getItem("hypoguard_db");
        if (!raw) return [];
        return JSON.parse(raw)[collection] || [];
    },
    save: function(collection, data) {
        const raw = localStorage.getItem("hypoguard_db");
        const fullDb = raw ? JSON.parse(raw) : {};
        fullDb[collection] = data;
        localStorage.setItem("hypoguard_db", JSON.stringify(fullDb));
        
        // Dispatch admin inspect refresh
        if (currentSession && currentSession.role === "admin" && activeTab === "admin-database") {
            inspectDbCollection(activeCollection);
        }
    },
    find: function(collection, query = {}) {
        const data = this.get(collection);
        logSystemEvent("info", `MongoDB Query: db.${collection}.find(${JSON.stringify(query)})`);
        return data.filter(item => {
            for (let key in query) {
                if (item[key] !== query[key]) return false;
            }
            return true;
        });
    },
    findOne: function(collection, query = {}) {
        const results = this.find(collection, query);
        return results.length > 0 ? results[0] : null;
    },
    insert: function(collection, doc) {
        const data = this.get(collection);
        const newDoc = { _id: doc._id || `${collection.slice(0,2)}_${Date.now()}_${Math.floor(Math.random()*1000)}`, ...doc };
        data.push(newDoc);
        this.save(collection, data);
        logSystemEvent("success", `MongoDB Insert: db.${collection}.insertOne(${JSON.stringify(newDoc)})`);
        return newDoc;
    },
    update: function(collection, query, updateFields) {
        const data = this.get(collection);
        let modifiedCount = 0;
        const updated = data.map(item => {
            let match = true;
            for (let key in query) {
                if (item[key] !== query[key]) match = false;
            }
            if (match) {
                modifiedCount++;
                return { ...item, ...updateFields };
            }
            return item;
        });
        this.save(collection, updated);
        logSystemEvent("success", `MongoDB Update: db.${collection}.updateMany(${JSON.stringify(query)}, ${JSON.stringify(updateFields)}) [Modified: ${modifiedCount}]`);
        return { modifiedCount };
    },
    delete: function(collection, query) {
        const data = this.get(collection);
        const beforeLen = data.length;
        const filtered = data.filter(item => {
            let match = true;
            for (let key in query) {
                if (item[key] !== query[key]) match = false;
            }
            return !match;
        });
        this.save(collection, filtered);
        const deletedCount = beforeLen - filtered.length;
        logSystemEvent("warn", `MongoDB Delete: db.${collection}.deleteMany(${JSON.stringify(query)}) [Deleted: ${deletedCount}]`);
        return { deletedCount };
    }
};

// Reset function
function resetLocalStorageDb() {
    localStorage.removeItem("hypoguard_db");
    initDb();
    alert("Local database reset to seeded defaults.");
}


// ==========================================
// 2. JWT AUTHENTICATION ENGINE
// ==========================================

const JWT_SECRET = "hypoguard_crypto_signature_2026";

const authService = {
    // Generate simulated JWT
    sign: function(userPayload) {
        const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
        const payload = btoa(JSON.stringify({
            sub: userPayload._id,
            email: userPayload.email,
            role: userPayload.role,
            name: userPayload.name,
            exp: Math.floor(Date.now() / 1000) + 60 * 60 // 1 hour expiration
        }));
        // Signature simulation
        const signature = btoa(header + "." + payload + JWT_SECRET).replace(/=/g, "");
        return `${header}.${payload}.${signature}`;
    },
    // Verify simulated JWT
    verify: function(token) {
        try {
            if (!token) return null;
            const parts = token.split(".");
            if (parts.length !== 3) return null;
            
            const payload = JSON.parse(atob(parts[1]));
            if (payload.exp < Math.floor(Date.now() / 1000)) {
                logSystemEvent("error", "JWT Token authentication verification failed: Token Expired");
                return null;
            }
            return payload;
        } catch (e) {
            logSystemEvent("error", "JWT Sign/Verify Error: Corrupted JWT syntax supplied.");
            return null;
        }
    }
};


// ==========================================
// 3. AI / ML CLASSIFICATION ENGINE
// ==========================================

const aiEngine = {
    // Multi-factor risk engine: Vitals + Mobile routine inputs
    predict: function(vitals, context = {}) {
        const { glucose, heartRate, gsr, skinTemperature, activityLevel, spo2, tremorIndex } = vitals;
        const { weight = 70, carbs = 50, activityDuration = 20, lastMealHours = 2 } = context;
        
        let normalProb = 0;
        let mildProb = 0;
        let moderateProb = 0;
        let severeProb = 0;

        // Base risk score (0-100+)
        let riskScore = 0;

        // 1. Glucose assessment
        if (glucose >= 90) {
            normalProb += 60;
        } else if (glucose >= 80) {
            normalProb += 40;
            mildProb += 20;
            riskScore += 10;
        } else if (glucose >= 70) {
            mildProb += 50;
            normalProb += 15;
            moderateProb += 15;
            riskScore += 25;
        } else if (glucose >= 55) {
            moderateProb += 65;
            mildProb += 15;
            severeProb += 20;
            riskScore += 55;
        } else { // Glucose < 55 mg/dL
            severeProb += 85;
            moderateProb += 15;
            riskScore += 80;
        }

        // 2. Heart rate assessment (MAX30102 Tachycardia response)
        if (heartRate > 115) {
            severeProb += 20;
            riskScore += 20;
        } else if (heartRate > 98) {
            moderateProb += 15;
            riskScore += 10;
        }

        // 3. SpO2 Assessment (MAX30102 oxygen level)
        if (spo2 < 93) {
            severeProb += 25;
            riskScore += 20;
        } else if (spo2 < 95) {
            moderateProb += 10;
            riskScore += 10;
        }

        // 4. GSR Sweating response (conductance increase / resistance drop)
        if (gsr > 650) {
            severeProb += 20;
            riskScore += 20;
        } else if (gsr > 450) {
            moderateProb += 10;
            riskScore += 10;
        }

        // 5. Skin temperature vasoconstriction (cold sweats)
        if (skinTemperature < 35.8) {
            severeProb += 10;
            riskScore += 10;
        }

        // 6. Tremor Index Assessment (MPU6050 accelerometer shakes)
        if (tremorIndex >= 6.0) {
            severeProb += 25;
            riskScore += 25;
        } else if (tremorIndex >= 3.5) {
            moderateProb += 15;
            riskScore += 15;
        }

        // 7. Context factors modifiers
        // Long time since meal + low carb intake = high risk spike
        if (lastMealHours > 4 && carbs < 20) {
            severeProb += 20;
            riskScore += 25;
            logSystemEvent("warn", `AI Context Mod: Meal gap (${lastMealHours}h) & low carbs (${carbs}g) elevated baseline risk.`);
        }
        
        // Prolonged active workouts
        if (lastMealHours > 3 && activityDuration > 45) {
            moderateProb += 15;
            riskScore += 15;
            logSystemEvent("info", `AI Context Mod: Active workout duration (${activityDuration}m) with post-meal gap modified threshold.`);
        }

        // Normalize probabilities to equal 100%
        const sum = normalProb + mildProb + moderateProb + severeProb;
        normalProb = Math.round((normalProb / sum) * 100);
        mildProb = Math.round((mildProb / sum) * 100);
        moderateProb = Math.round((moderateProb / sum) * 100);
        severeProb = 100 - (normalProb + mildProb + moderateProb); 

        // Map classification to Low, Moderate, High Risk
        let riskLevel = "Low Risk";
        let finalConfidence = normalProb;

        if (severeProb >= 40 || riskScore >= 65) {
            riskLevel = "High Risk";
            finalConfidence = severeProb;
        } else if (moderateProb >= 35 || riskScore >= 35) {
            riskLevel = "Moderate Risk";
            finalConfidence = moderateProb;
        } else {
            riskLevel = "Low Risk";
            finalConfidence = normalProb;
        }

        if (finalConfidence < 50) finalConfidence = 50 + (finalConfidence / 2);

        return {
            riskLevel,
            confidence: parseFloat(finalConfidence.toFixed(1)),
            probabilities: {
                normal: normalProb,
                mild: mildProb,
                moderate: moderateProb,
                severe: severeProb
            }
        };
    }
};


// ==========================================
// 4. REST API GATEWAY & MIDDWARE
// ==========================================

const apiGateway = {
    handle: function(method, endpoint, headers, body) {
        logSystemEvent("info", `API Incoming Request: ${method} ${endpoint}`);
        const latency = Math.round(5 + Math.random() * 25);
        
        let authUser = null;
        if (headers && headers.Authorization) {
            const token = headers.Authorization.replace("Bearer ", "");
            authUser = authService.verify(token);
        }

        if (endpoint !== "/api/auth/login" && endpoint !== "/api/auth/register" && !authUser) {
            return {
                status: 401,
                latency: `${latency}ms`,
                response: { error: "Unauthorized. JWT Token verification signature invalid or expired." }
            };
        }

        try {
            switch(endpoint) {
                case "/api/auth/register":
                    return this.registerUser(body, latency);
                case "/api/auth/login":
                    return this.loginUser(body, latency);
                case "/api/sensor/upload":
                    return this.uploadSensorData(authUser, body, latency);
                case "/api/patient/context":
                    return this.uploadPatientContext(authUser, body, latency);
                case "/api/devices/register":
                    return this.registerDevice(authUser, body, latency);
                case "/api/alerts/active":
                    return this.getActiveAlerts(authUser, latency);
                default:
                    return { status: 404, latency: `${latency}ms`, response: { error: "API Route Endpoint Not Found" } };
            }
        } catch (e) {
            logSystemEvent("error", `API Gateway Handler crash: ${e.message}`);
            return { status: 500, latency: `${latency}ms`, response: { error: "Internal Server Error" } };
        }
    },

    registerUser: function(body, latency) {
        const { email, password, role, name } = JSON.parse(body);
        if (!email || !password || !role || !name) {
            return { status: 400, latency: `${latency}ms`, response: { error: "Bad Request. Missing fields." } };
        }

        const existing = db.findOne("users", { email });
        if (existing) {
            return { status: 409, latency: `${latency}ms`, response: { error: "Conflict. User with this email already exists." } };
        }

        const user = db.insert("users", { email, password, role, name, createdAt: new Date().toISOString() });
        
        if (role === "patient") {
            db.insert("patients", {
                userId: user._id,
                name: user.name,
                age: 28 + Math.floor(Math.random() * 40),
                gender: Math.random() > 0.5 ? "Female" : "Male",
                baselineHR: 70,
                baselineGlucose: 95,
                doctorId: "d_1",
                caregiverId: "cg_1",
                emergencyGps: { lat: 40.7128, lng: -74.0060 },
                weight: 70,
                carbs: 60,
                activityDuration: 20,
                lastMealHours: 2
            });
        } else if (role === "doctor") {
            db.insert("doctors", {
                userId: user._id,
                name: user.name,
                specialty: "General Endocrinology",
                clinic: "City Health Endocrinologists"
            });
        }

        const token = authService.sign(user);
        return {
            status: 201,
            latency: `${latency}ms`,
            response: { success: true, token, user: { _id: user._id, email: user.email, role: user.role, name: user.name } }
        };
    },

    loginUser: function(body, latency) {
        const { email, password } = JSON.parse(body);
        const user = db.findOne("users", { email, password });
        
        if (!user) {
            return { status: 401, latency: `${latency}ms`, response: { error: "Invalid credentials. Auth failed." } };
        }

        const token = authService.sign(user);
        return {
            status: 200,
            latency: `${latency}ms`,
            response: { success: true, token, user: { _id: user._id, email: user.email, role: user.role, name: user.name } }
        };
    },

    uploadSensorData: function(authUser, body, latency) {
        const data = JSON.parse(body);
        const { heartRate, skinTemperature, gsr, activityLevel, glucose, spo2, tremorIndex } = data;
        
        const patient = db.findOne("patients", { userId: authUser.sub });
        if (!patient) {
            return { status: 403, latency: `${latency}ms`, response: { error: "Forbidden. User is not registered as active clinical Patient." } };
        }

        const sensorEntry = db.insert("sensorData", {
            patientId: patient._id,
            heartRate: Number(heartRate),
            skinTemperature: Number(skinTemperature),
            gsr: Number(gsr),
            spo2: Number(spo2 || 98),
            tremorIndex: Number(tremorIndex || 1.0),
            activityLevel: activityLevel || "Low",
            glucose: Number(glucose),
            timestamp: new Date().toISOString()
        });

        // Run diagnostic predictions combining vitals + user context vectors
        const mlResult = aiEngine.predict(
            {
                glucose: Number(glucose),
                heartRate: Number(heartRate),
                gsr: Number(gsr),
                skinTemperature: Number(skinTemperature),
                spo2: Number(spo2 || 98),
                tremorIndex: Number(tremorIndex || 1.0),
                activityLevel: activityLevel || "Low"
            },
            {
                weight: patient.weight,
                carbs: patient.carbs,
                activityDuration: patient.activityDuration,
                lastMealHours: patient.lastMealHours
            }
        );

        const predictionEntry = db.insert("predictions", {
            patientId: patient._id,
            sensorDataId: sensorEntry._id,
            timestamp: sensorEntry.timestamp,
            glucose: Number(glucose),
            riskLevel: mlResult.riskLevel,
            confidence: mlResult.confidence,
            probabilities: mlResult.probabilities
        });

        let alertTriggered = false;
        if (mlResult.riskLevel === "High Risk") {
            alertTriggered = true;
            const activeAlert = db.insert("alerts", {
                patientId: patient._id,
                patientName: patient.name,
                glucose: Number(glucose),
                riskLevel: mlResult.riskLevel,
                message: `Warning: Possible Hypoglycemia Detected. Immediate attention required.`,
                timestamp: sensorEntry.timestamp,
                gps: patient.emergencyGps,
                status: "active"
            });
            
            triggerEmergencyDispatch(activeAlert);
        }

        return {
            status: 200,
            latency: `${latency}ms`,
            response: {
                success: true,
                sensorData: sensorEntry,
                prediction: predictionEntry,
                alertTriggered
            }
        };
    },

    uploadPatientContext: function(authUser, body, latency) {
        const data = JSON.parse(body);
        const { weight, carbs, activityDuration, lastMealHours } = data;

        const patient = db.findOne("patients", { userId: authUser.sub });
        if (!patient) {
            return { status: 403, latency: `${latency}ms`, response: { error: "Forbidden. Context update from Patient deck only." } };
        }

        db.update("patients", { _id: patient._id }, {
            weight: Number(weight),
            carbs: Number(carbs),
            activityDuration: Number(activityDuration),
            lastMealHours: Number(lastMealHours)
        });

        logSystemEvent("success", `REST Gateway: Updated patient context vector: Weight ${weight}kg, Carbs ${carbs}g, Last Meal ${lastMealHours}h ago.`);

        return {
            status: 200,
            latency: `${latency}ms`,
            response: { success: true, message: "Patient routine context updated in MongoDB." }
        };
    },

    registerDevice: function(authUser, body, latency) {
        const { deviceName, mac } = JSON.parse(body);
        if (!deviceName || !mac) {
            return { status: 400, latency: `${latency}ms`, response: { error: "Bad Request. MAC details missing." } };
        }

        const patient = db.findOne("patients", { userId: authUser.sub });
        if (!patient) {
            return { status: 403, latency: `${latency}ms`, response: { error: "Forbidden. Register device from Patient deck only." } };
        }

        db.update("patients", { _id: patient._id }, { deviceMac: mac, deviceName: deviceName });
        
        return {
            status: 200,
            latency: `${latency}ms`,
            response: { success: true, message: `Device '${deviceName}' bound successfully.`, device: { deviceName, mac } }
        };
    },

    getActiveAlerts: function(authUser, latency) {
        let alerts = [];
        if (authUser.role === "caregiver") {
            const caregiver = db.findOne("caregivers", { userId: authUser.sub });
            alerts = db.find("alerts", { patientId: caregiver.linkedPatientId, status: "active" });
        } else if (authUser.role === "doctor") {
            alerts = db.find("alerts", { status: "active" });
        } else if (authUser.role === "patient") {
            const patient = db.findOne("patients", { userId: authUser.sub });
            alerts = db.find("alerts", { patientId: patient._id, status: "active" });
        } else {
            alerts = db.find("alerts");
        }
        
        return {
            status: 200,
            latency: `${latency}ms`,
            response: { alerts }
        };
    }
};


// ==========================================
// 5. EMERGENCY ALERT DISPATCH & AUDIO SIREN
// ==========================================

let audioCtx = null;
let sirenInterval = null;

function triggerEmergencyDispatch(alertDoc) {
    logSystemEvent("error", `!!! EMERGENCY DISPATCH !!! ALERT TRIGGERED: ${alertDoc.message}`);
    
    // 1. Browser Native Push notification
    if (Notification.permission === "granted") {
        new Notification("HypoGuard - EMERGENCY ALERT", {
            body: alertDoc.message,
            icon: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/svgs/solid/triangle-exclamation.svg"
        });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                new Notification("HypoGuard - EMERGENCY ALERT", { body: alertDoc.message });
            }
        });
    }

    // 2. Play Web Audio Siren Beep
    playSirenSound();

    // 3. Show emergency popup Banner globally
    const banner = document.getElementById("emergency-alarm");
    if (banner) {
        document.getElementById("emergency-msg").innerText = `Warning: Possible Hypoglycemia Detected for Patient ${alertDoc.patientName} (${alertDoc.glucose} mg/dL). Immediate action required.`;
        banner.style.display = "block";
    }

    // 4. Log mock SMS carrier transmission
    logSystemEvent("warn", `[SMS Broadcast] Outgoing SMS sent to Caregiver (Sarah Jenkins): "${alertDoc.message} Patient ${alertDoc.patientName} is located at GPS: ${alertDoc.gps.lat}, ${alertDoc.gps.lng}"`);
    logSystemEvent("warn", `[SMS Broadcast] Outgoing SMS sent to Clinic Doctor (Dr. Evelyn Archer): "Patient ${alertDoc.patientName} severe hypoglycemia threshold breach: Glucose ${alertDoc.glucose} mg/dL. Vitals logs synchronized."`);
}

function playSirenSound() {
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        if (sirenInterval) return; // already playing
        
        sirenInterval = setInterval(() => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.frequency.value = (new Date().getSeconds() % 2 === 0) ? 880 : 1100;
            gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.4);
        }, 500);
    } catch(e) {
        logSystemEvent("error", "Web Audio API siren execution blocked. Interaction needed.");
    }
}

function muteEmergencyAlarm() {
    if (sirenInterval) {
        clearInterval(sirenInterval);
        sirenInterval = null;
        logSystemEvent("info", "Emergency Audio Siren Muted.");
    }
}

function dismissEmergencyAlarm() {
    muteEmergencyAlarm();
    const banner = document.getElementById("emergency-alarm");
    if (banner) banner.style.display = "none";
    
    db.update("alerts", { status: "active" }, { status: "resolved" });
    logSystemEvent("success", "Active Emergency warnings dismissed and resolved in MongoDB.");
    
    if (currentSession) {
        initPortalControllers(currentSession.role);
    }
}


// ==========================================
// 6. DYNAMIC UI ROUTER
// ==========================================

let currentSession = null;
let activeTab = "patient-dashboard";
let activeCollection = "users";

function navigateTo(page) {
    const landing = document.getElementById("landing-section");
    const portals = document.getElementById("portal-container");
    const explorer = document.getElementById("api-explorer-section");
    
    // Safeguard for pages like mobile.html that don't have landing pages
    if (!landing && !portals && !explorer) return;

    document.querySelectorAll(".nav-links a").forEach(a => a.classList.remove("active"));
    
    if (page === "landing") {
        if (landing) landing.style.display = "block";
        if (portals) portals.style.display = "none";
        if (explorer) explorer.style.display = "none";
        const navHome = document.getElementById("nav-home");
        if (navHome) navHome.classList.add("active");
    } else if (page === "api-explorer") {
        if (landing) landing.style.display = "none";
        if (portals) portals.style.display = "none";
        if (explorer) explorer.style.display = "block";
        const navApi = document.getElementById("nav-api");
        if (navApi) navApi.classList.add("active");
        initApiSandbox();
    } else if (page === "portal" && currentSession) {
        if (landing) landing.style.display = "none";
        if (explorer) explorer.style.display = "none";
        if (portals) portals.style.display = "block";
        loadPortalLayout(currentSession.role);
    }
}

function scrollToElement(id) {
    navigateTo("landing");
    setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
}


// ==========================================
// 7. USER AUTHENTICATION UI
// ==========================================

let activeAuthRole = "patient";
let activeAuthMode = "login";

function openAuthModal(mode) {
    activeAuthMode = mode;
    const modal = document.getElementById("auth-modal");
    modal.classList.add("active");
    switchAuthView(mode);
}

function closeAuthModal() {
    document.getElementById("auth-modal").classList.remove("active");
}

function selectAuthRole(role) {
    activeAuthRole = role;
    document.querySelectorAll("#auth-role-selector button").forEach(btn => {
        btn.classList.remove("active");
        if (btn.innerText.toLowerCase() === role) btn.classList.add("active");
    });
}

function switchAuthView(mode) {
    activeAuthMode = mode;
    const title = document.getElementById("auth-modal-title");
    const submitBtn = document.getElementById("auth-submit-btn");
    const footer = document.getElementById("auth-footer");
    
    const nameField = document.getElementById("auth-field-name");
    const passField = document.getElementById("auth-field-password");
    const forgotLink = document.getElementById("auth-forgot-trigger");
    const roleSelector = document.getElementById("auth-role-selector");

    roleSelector.style.display = "grid";
    nameField.style.display = "none";
    passField.style.display = "flex";
    forgotLink.style.display = "block";

    if (mode === "login") {
        title.innerText = "Sign In to HypoGuard";
        submitBtn.innerText = "Sign In";
        footer.innerHTML = `Don't have an account? <span onclick="switchAuthView('register')">Register here</span>`;
    } else if (mode === "register") {
        title.innerText = "Register HypoGuard Portal";
        submitBtn.innerText = "Register";
        nameField.style.display = "flex";
        forgotLink.style.display = "none";
        footer.innerHTML = `Already have an account? <span onclick="switchAuthView('login')">Sign In here</span>`;
    } else if (mode === "forgot") {
        title.innerText = "Password Reset Request";
        submitBtn.innerText = "Send Reset Link";
        passField.style.display = "none";
        forgotLink.style.display = "none";
        roleSelector.style.display = "none";
        footer.innerHTML = `Back to <span onclick="switchAuthView('login')">Sign In</span>`;
    }
}

function handleAuthSubmit(event) {
    event.preventDefault();
    const email = document.getElementById("auth-email").value;
    const password = document.getElementById("auth-password").value;
    const name = document.getElementById("auth-name").value;

    let apiResult;
    if (activeAuthMode === "login") {
        apiResult = apiGateway.handle("POST", "/api/auth/login", null, JSON.stringify({ email, password }));
    } else if (activeAuthMode === "register") {
        apiResult = apiGateway.handle("POST", "/api/auth/register", null, JSON.stringify({ email, password, role: activeAuthRole, name }));
    } else {
        alert(`Reset credentials instruction link transmitted to: ${email}`);
        closeAuthModal();
        return;
    }

    if (apiResult.status === 200 || apiResult.status === 201) {
        currentSession = {
            token: apiResult.response.token,
            role: apiResult.response.user.role,
            email: apiResult.response.user.email,
            name: apiResult.response.user.name
        };
        closeAuthModal();
        updateNavControls();
        navigateTo("portal");
    } else {
        alert(`Authentication Error: ${apiResult.response.error}`);
    }
}

function handleLogout() {
    logSystemEvent("info", `User Session: ${currentSession.name} logged out.`);
    currentSession = null;
    updateNavControls();
    navigateTo("landing");
}

function updateNavControls() {
    const controls = document.getElementById("auth-nav-controls");
    if (currentSession) {
        controls.innerHTML = `
            <span style="font-size:0.9rem; color:var(--text-secondary);"><i class="fa-solid fa-circle-user"></i> ${currentSession.name}</span>
            <button class="btn btn-primary" onclick="navigateTo('portal')"><i class="fa-solid fa-gauge"></i> Dashboard</button>
            <button class="btn btn-secondary" onclick="handleLogout()"><i class="fa-solid fa-right-from-bracket"></i> Sign Out</button>
        `;
    } else {
        controls.innerHTML = `
            <button class="btn btn-secondary" onclick="openAuthModal('login')">Log In</button>
            <button class="btn btn-primary" onclick="openAuthModal('register')">Get Started</button>
        `;
    }
}


// ==========================================
// 8. PORTALS UI ENGINE & TEMPLATE LOADER
// ==========================================

function loadPortalLayout(role) {
    const container = document.getElementById("portal-container");
    const template = document.getElementById(`tpl-${role}-portal`);
    if (!template) return;
    
    cleanupChartsAndMap();
    container.innerHTML = "";
    container.appendChild(template.content.cloneNode(true));
    
    if (role === "patient") activeTab = "patient-dashboard";
    else if (role === "doctor") activeTab = "doctor-patients";
    else if (role === "caregiver") activeTab = "caregiver-dashboard";
    else if (role === "admin") activeTab = "admin-users";
    
    initPortalControllers(role);
}

function switchPortalTab(tabId) {
    activeTab = tabId;
    
    document.querySelectorAll(".portal-sidebar .sidebar-link").forEach(link => {
        link.classList.remove("active");
        if (link.getAttribute("onclick").includes(tabId)) link.classList.add("active");
    });

    document.querySelectorAll(".portal-main .portal-tab-content").forEach(pane => {
        pane.style.display = "none";
    });
    
    const targetPane = document.getElementById(`${currentSession.role}-tab-${tabId}`);
    if (targetPane) targetPane.style.display = "block";
    
    initPortalControllers(currentSession.role);
}

let patientLiveChart = null;
let patientHistoryChart = null;
let doctorDetailLiveChart = null;
let caregiverMapObj = null;
let caregiverMapMarker = null;
let telemetryLoop = null;

function cleanupChartsAndMap() {
    if (patientLiveChart) { patientLiveChart.destroy(); patientLiveChart = null; }
    if (patientHistoryChart) { patientHistoryChart.destroy(); patientHistoryChart = null; }
    if (doctorDetailLiveChart) { doctorDetailLiveChart.destroy(); doctorDetailLiveChart = null; }
    if (caregiverMapObj) { caregiverMapObj.remove(); caregiverMapObj = null; caregiverMapMarker = null; }
    if (telemetryLoop) { clearInterval(telemetryLoop); telemetryLoop = null; }
}

function initPortalControllers(role) {
    if (role === "patient") {
        document.querySelectorAll(".patient-name-placeholder").forEach(el => el.innerText = currentSession.name);
        
        if (activeTab === "patient-dashboard") {
            refreshPatientDashboardVitals();
            
            // Sync context sliders to seeded user values
            const patient = db.findOne("patients", { userId: currentSession.sub });
            if (patient) {
                document.getElementById("ctx-weight").value = patient.weight || 70;
                document.getElementById("ctx-carbs").value = patient.carbs || 60;
                document.getElementById("ctx-activity").value = patient.activityDuration || 20;
                document.getElementById("ctx-meal-hours").value = patient.lastMealHours || 2;
            }

            if (!telemetryLoop) {
                telemetryLoop = setInterval(runPatientTelemetryInterval, 1000);
            }
            initPatientLiveChart();
        } else {
            if (telemetryLoop) { clearInterval(telemetryLoop); telemetryLoop = null; }
        }
        
        if (activeTab === "patient-history") {
            initPatientHistoryChart();
        }
    } 
    else if (role === "doctor") {
        if (activeTab === "doctor-patients") {
            renderDoctorPatientsList();
        }
        if (activeTab === "doctor-alerts") {
            renderDoctorAlertsReview();
        }
    } 
    else if (role === "caregiver") {
        if (activeTab === "caregiver-dashboard") {
            renderCaregiverDashboard();
            initCaregiverMap();
            if (!telemetryLoop) {
                telemetryLoop = setInterval(renderCaregiverDashboard, 1000);
            }
        } else {
            if (telemetryLoop) { clearInterval(telemetryLoop); telemetryLoop = null; }
        }
    } 
    else if (role === "admin") {
        if (activeTab === "admin-users") renderAdminUsers();
        if (activeTab === "admin-devices") renderAdminDevices();
        if (activeTab === "admin-database") inspectDbCollection(activeCollection);
        if (activeTab === "admin-logs") renderAdminLogs();
    }
}


// ==========================================
// 9. PATIENT PORTAL CONTROLLERS & SIMULATOR
// ==========================================

const simulatedVitals = {
    glucose: 85,
    heartRate: 72,
    spo2: 98,
    gsr: 250,
    skinTemperature: 36.5,
    tremorIndex: 1.0,
    activityLevel: "Low"
};

let bleConnected = false;
let bleDeviceName = null;

function updateSimulatedVital(metric, value) {
    let targetMetric = metric;
    if (metric === "temp") targetMetric = "skinTemperature";
    else if (metric === "tremor") targetMetric = "tremorIndex";

    simulatedVitals[targetMetric] = Number(value);
    
    const suffix = metric === "glucose" ? " mg/dL" : 
                   metric === "heartRate" ? " BPM" : 
                   metric === "gsr" ? " Ω" : 
                   metric === "spo2" ? " %" : 
                   metric === "tremor" ? " Hz" : " °C";
                   
    const label = document.getElementById(`val-sim-${metric}`);
    if (label) label.innerText = `${value}${suffix}`;

    logSystemEvent("info", `BLE Simulator: Sensor adjustments made [${metric} = ${value}]`);
}

function handlePatientContextSubmit(event) {
    event.preventDefault();
    if (!currentSession) return;

    const weight = document.getElementById("ctx-weight").value;
    const carbs = document.getElementById("ctx-carbs").value;
    const activityDuration = document.getElementById("ctx-activity").value;
    const lastMealHours = document.getElementById("ctx-meal-hours").value;

    const response = apiGateway.handle(
        "POST",
        "/api/patient/context",
        { Authorization: `Bearer ${currentSession.token}` },
        JSON.stringify({ weight, carbs, activityDuration, lastMealHours })
    );

    if (response.status === 200) {
        alert("Mobile App Context Sync Vector updated.");
        runPatientTelemetryInterval(); // immediately trigger prediction recalculation
    }
}

function runPatientTelemetryInterval() {
    if (!currentSession) return;
    
    if (bleConnected) {
        // Micro vital adjustments
        simulatedVitals.heartRate += Math.round((Math.random() - 0.5) * 2);
        simulatedVitals.gsr += Math.round((Math.random() - 0.5) * 6);
        simulatedVitals.skinTemperature = parseFloat((simulatedVitals.skinTemperature + (Math.random() - 0.5) * 0.05).toFixed(2));
        simulatedVitals.glucose += Math.round((Math.random() - 0.5) * 2);
        simulatedVitals.spo2 = Math.round(simulatedVitals.spo2 + (Math.random() - 0.5) * 0.5);
        simulatedVitals.tremorIndex = parseFloat((simulatedVitals.tremorIndex + (Math.random() - 0.5) * 0.2).toFixed(2));

        if (simulatedVitals.heartRate < 50) simulatedVitals.heartRate = 50;
        if (simulatedVitals.heartRate > 150) simulatedVitals.heartRate = 150;
        if (simulatedVitals.glucose < 40) simulatedVitals.glucose = 40;
        if (simulatedVitals.glucose > 160) simulatedVitals.glucose = 160;
        if (simulatedVitals.spo2 < 80) simulatedVitals.spo2 = 80;
        if (simulatedVitals.spo2 > 100) simulatedVitals.spo2 = 100;
        if (simulatedVitals.tremorIndex < 0.2) simulatedVitals.tremorIndex = 0.2;
        if (simulatedVitals.tremorIndex > 12) simulatedVitals.tremorIndex = 12;
        
        // Push sensor data via REST API simulation
        apiGateway.handle(
            "POST", 
            "/api/sensor/upload", 
            { Authorization: `Bearer ${currentSession.token}` }, 
            JSON.stringify(simulatedVitals)
        );

        refreshPatientDashboardVitals();
        appendPatientChartPoint(simulatedVitals.glucose, simulatedVitals.heartRate, simulatedVitals.spo2);
        syncSlidersToSimulated();
    }
}

function syncSlidersToSimulated() {
    const slGlucose = document.getElementById("slider-glucose");
    const slHR = document.getElementById("slider-heartRate");
    const slGsr = document.getElementById("slider-gsr");
    const slTemp = document.getElementById("slider-temp");
    const slSpO2 = document.getElementById("slider-spo2");
    const slTremor = document.getElementById("slider-tremor");

    if (slGlucose) slGlucose.value = simulatedVitals.glucose;
    if (slHR) slHR.value = simulatedVitals.heartRate;
    if (slGsr) slGsr.value = simulatedVitals.gsr;
    if (slTemp) slTemp.value = Math.round(simulatedVitals.skinTemperature * 10);
    if (slSpO2) slSpO2.value = simulatedVitals.spo2;
    if (slTremor) slTremor.value = Math.round(simulatedVitals.tremorIndex);
    
    updateSimSliderLabels();
}

function updateSimSliderLabels() {
    const lg = document.getElementById("val-sim-glucose");
    const lh = document.getElementById("val-sim-heartRate");
    const lgs = document.getElementById("val-sim-gsr");
    const lt = document.getElementById("val-sim-temp");
    const lo = document.getElementById("val-sim-spo2");
    const ltr = document.getElementById("val-sim-tremor");

    if (lg) lg.innerText = `${simulatedVitals.glucose} mg/dL`;
    if (lh) lh.innerText = `${simulatedVitals.heartRate} BPM`;
    if (lgs) lgs.innerText = `${simulatedVitals.gsr} Ω`;
    if (lt) lt.innerText = `${simulatedVitals.skinTemperature} °C`;
    if (lo) lo.innerText = `${simulatedVitals.spo2} %`;
    if (ltr) ltr.innerText = `${simulatedVitals.tremorIndex} Hz`;
}

function refreshPatientDashboardVitals() {
    const activeData = db.find("sensorData", { patientId: "p_1" });
    const activePredictions = db.find("predictions", { patientId: "p_1" });
    
    if (activeData.length === 0) return;
    
    const latest = activeData[activeData.length - 1];
    const latestPred = activePredictions[activePredictions.length - 1];

    document.getElementById("val-glucose").innerText = latest.glucose;
    document.getElementById("val-heartRate").innerText = latest.heartRate;
    document.getElementById("val-skinTemperature").innerText = latest.skinTemperature;
    document.getElementById("val-gsr").innerText = latest.gsr;
    
    const spo2El = document.getElementById("val-spo2");
    const tremorEl = document.getElementById("val-tremor");
    if (spo2El) spo2El.innerText = latest.spo2 || 98;
    if (tremorEl) tremorEl.innerText = latest.tremorIndex || 1.0;

    updateVitalStatusBadge("glucose", latest.glucose);
    updateVitalStatusBadge("heartRate", latest.heartRate);
    updateVitalStatusBadge("skinTemperature", latest.skinTemperature);
    updateVitalStatusBadge("gsr", latest.gsr);
    updateVitalStatusBadge("spo2", latest.spo2 || 98);
    updateVitalStatusBadge("tremor", latest.tremorIndex || 1.0);

    if (latestPred) {
        const riskLbl = document.getElementById("ai-risk-lbl");
        const confLbl = document.getElementById("ai-confidence-lbl");
        const gaugeFill = document.getElementById("gauge-risk-fill");
        
        if (riskLbl) riskLbl.innerText = latestPred.riskLevel;
        if (confLbl) confLbl.innerText = `Confidence: ${latestPred.confidence}%`;
        
        let riskRatio = 0; 
        let strokeColor = "var(--success)";
        if (latestPred.riskLevel === "Moderate Risk") { riskRatio = 0.5; strokeColor = "var(--warning)"; }
        else if (latestPred.riskLevel === "High Risk") { riskRatio = 1.0; strokeColor = "var(--danger)"; }
        
        if (gaugeFill) {
            gaugeFill.style.strokeDashoffset = 220 - (220 * riskRatio);
            gaugeFill.style.stroke = strokeColor;
        }

        updateProbBar("normal", latestPred.probabilities.normal);
        updateProbBar("mild", latestPred.probabilities.mild);
        updateProbBar("moderate", latestPred.probabilities.moderate);
        updateProbBar("severe", latestPred.probabilities.severe);
    }

    const bleBadge = document.getElementById("ble-status-lbl");
    if (bleBadge) {
        if (bleConnected) {
            bleBadge.className = "ble-badge connected";
            bleBadge.innerHTML = `<span class="pulse-dot"></span>Connected: ${bleDeviceName}`;
        } else {
            bleBadge.className = "ble-badge disconnected";
            bleBadge.innerHTML = `<span class="pulse-dot"></span>Disconnected`;
        }
    }

    const patientRecs = db.find("recommendations", { patientId: "p_1" });
    const recContainer = document.getElementById("patient-recommendations-list");
    if (recContainer && patientRecs) {
        recContainer.innerHTML = patientRecs.reverse().map(rec => `
            <div class="rec-box">
                <div class="rec-meta">${rec.doctorName} | Cardiology | ${new Date(rec.timestamp).toLocaleTimeString()}</div>
                <div class="rec-text">${rec.message}</div>
            </div>
        `).join("");
    }
}

function updateVitalStatusBadge(metric, value) {
    const el = document.getElementById(`status-${metric}`);
    if (!el) return;

    if (metric === "glucose") {
        if (value >= 80) { el.innerText = "Stable"; el.className = "vital-status normal"; }
        else if (value >= 70) { el.innerText = "Borderline"; el.className = "vital-status warning"; }
        else { el.innerText = "Hypoglycemic"; el.className = "vital-status danger"; }
    } else if (metric === "heartRate") {
        if (value < 90) { el.innerText = "Resting"; el.className = "vital-status normal"; }
        else if (value <= 110) { el.innerText = "Elevated"; el.className = "vital-status warning"; }
        else { el.innerText = "Tachycardia"; el.className = "vital-status danger"; }
    } else if (metric === "spo2") {
        if (value >= 95) { el.innerText = "Optimal"; el.className = "vital-status normal"; }
        else if (value >= 93) { el.innerText = "Borderline"; el.className = "vital-status warning"; }
        else { el.innerText = "Hypoxia Shock"; el.className = "vital-status danger"; }
    } else if (metric === "skinTemperature") {
        if (value >= 36.0 && value <= 37.5) { el.innerText = "Normal"; el.className = "vital-status normal"; }
        else { el.innerText = "Clammy Cold"; el.className = "vital-status danger"; }
    } else if (metric === "gsr") {
        if (value <= 350) { el.innerText = "Stable Conductance"; el.className = "vital-status normal"; }
        else if (value <= 550) { el.innerText = "Sweating"; el.className = "vital-status warning"; }
        else { el.innerText = "Heavy Sweat"; el.className = "vital-status danger"; }
    } else if (metric === "tremor") {
        if (value < 2.0) { el.innerText = "No Tremors"; el.className = "vital-status normal"; }
        else if (value < 5.0) { el.innerText = "Mild Shaking"; el.className = "vital-status warning"; }
        else { el.innerText = "Severe Tremors"; el.className = "vital-status danger"; }
    }
}

function updateProbBar(label, value) {
    const bar = document.getElementById(`prob-${label}-bar`);
    const valText = document.getElementById(`prob-${label}-val`);
    if (bar) bar.style.width = `${value}%`;
    if (valText) valText.innerText = `${value}%`;
}


// ==========================================
// 10. WEB BLUETOOTH & SIMULATED CONNECTIVITY
// ==========================================

function initiateBleScan() {
    const list = document.getElementById("ble-discovered-list");
    const spinner = document.getElementById("ble-scanning-spinner");
    
    if (list) list.innerHTML = "";
    if (spinner) spinner.style.display = "flex";
    
    logSystemEvent("info", "Web Bluetooth: Requesting BLE scan (Heart Rate Service GATT UUID 0x180D)...");

    if (navigator.bluetooth) {
        navigator.bluetooth.requestDevice({
            filters: [{ services: ['heart_rate'] }]
        })
        .then(device => {
            logSystemEvent("success", `Web Bluetooth bound: Device '${device.name}' discovered.`);
            if (spinner) spinner.style.display = "none";
            renderScannedDevices([{ name: device.name, id: device.id, real: true }]);
        })
        .catch(err => {
            logSystemEvent("error", `Web Bluetooth scan cancelled: ${err.message}. Initializing simulation fallback.`);
            triggerMockBleDiscover();
        });
    } else {
        logSystemEvent("warn", "Web Bluetooth API not supported in current browser environment. Reverting to simulator scan.");
        setTimeout(triggerMockBleDiscover, 1200);
    }
}

function triggerMockBleDiscover() {
    const spinner = document.getElementById("ble-scanning-spinner");
    if (spinner) spinner.style.display = "none";
    
    const mockBleDevices = [
        { name: "HypoGuard Band X1", mac: "D2:E5:C4:F3:11:AB", signal: "-55 dBm" },
        { name: "FitVitals HeartRate Sensor", mac: "C4:A1:39:BB:50:FE", signal: "-72 dBm" },
        { name: "GlucoSkin Sweat patch", mac: "F8:29:EE:12:3C:90", signal: "-48 dBm" }
    ];
    renderScannedDevices(mockBleDevices);
}

function renderScannedDevices(devices) {
    const list = document.getElementById("ble-discovered-list");
    if (!list) return;

    list.innerHTML = devices.map((d, index) => `
        <div class="device-item">
            <div class="device-info">
                <div style="font-size:1.5rem; color:var(--accent-cyan);"><i class="fa-solid fa-microchip"></i></div>
                <div>
                    <div class="device-name">${d.name}</div>
                    <div class="device-mac">${d.mac || d.id}</div>
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:16px;">
                <span class="device-signal"><i class="fa-solid fa-signal"></i> ${d.signal || 'Strong'}</span>
                <button class="btn btn-primary btn-sm" onclick="connectBleDevice('${d.name}', '${d.mac || d.id}')">Pair & Connect</button>
            </div>
        </div>
    `).join("");
}

function connectBleDevice(name, id) {
    logSystemEvent("info", `GATT Protocol: Connecting to GATT server on UUID: ${id}...`);
    
    setTimeout(() => {
        bleConnected = true;
        bleDeviceName = name;
        
        const response = apiGateway.handle(
            "POST", 
            "/api/devices/register", 
            { Authorization: `Bearer ${currentSession.token}` }, 
            JSON.stringify({ deviceName: name, mac: id })
        );

        logSystemEvent("success", `REST Gateway Response status: ${response.status} | Bind result: ${response.response.message}`);
        logSystemEvent("success", `GATT Server: Wearable device fully paired. Live telemetry synchronized.`);
        
        runPatientTelemetryInterval();
        switchPortalTab("patient-dashboard");
    }, 800);
}

function simulateBleConnect() {
    connectBleDevice("HypoGuard Band Simulator", "MOCK-SIM-GATT-13");
}

function disconnectBle() {
    bleConnected = false;
    bleDeviceName = null;
    logSystemEvent("warn", "GATT Service: Bluetooth wearable disconnected. Telemetry stream paused.");
    refreshPatientDashboardVitals();
}


// ==========================================
// 11. CHARTING WRAPPER (Chart.js)
// ==========================================

function initPatientLiveChart() {
    const ctx = document.getElementById("chart-patient-live");
    if (!ctx) return;
    
    if (patientLiveChart) { patientLiveChart.destroy(); }

    const timeLabels = [];
    const glucoseData = [];
    const heartRateData = [];
    const spo2Data = [];

    const now = new Date();
    for (let i = 10; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 5 * 1000);
        timeLabels.push(time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        glucoseData.push(simulatedVitals.glucose + Math.round((Math.random() - 0.5) * 2));
        heartRateData.push(simulatedVitals.heartRate + Math.round((Math.random() - 0.5) * 4));
        spo2Data.push(simulatedVitals.spo2);
    }

    patientLiveChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeLabels,
            datasets: [
                {
                    label: 'Glucose (mg/dL)',
                    data: glucoseData,
                    borderColor: '#00f2fe',
                    backgroundColor: 'rgba(0, 242, 254, 0.05)',
                    borderWidth: 2,
                    tension: 0.35,
                    yAxisID: 'y-glucose',
                    fill: true
                },
                {
                    label: 'Heart Rate (BPM)',
                    data: heartRateData,
                    borderColor: '#ff3344',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    tension: 0.35,
                    yAxisID: 'y-hr'
                },
                {
                    label: 'Blood Oxygen (SpO2 %)',
                    data: spo2Data,
                    borderColor: '#05e3be',
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    tension: 0.35,
                    yAxisID: 'y-spo2'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.03)' },
                    ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
                },
                'y-glucose': {
                    position: 'left',
                    min: 30,
                    max: 170,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#00f2fe', font: { family: 'Outfit' } }
                },
                'y-hr': {
                    position: 'right',
                    min: 40,
                    max: 160,
                    grid: { drawOnChartArea: false },
                    ticks: { color: '#ff3344', font: { family: 'Outfit' } }
                },
                'y-spo2': {
                    position: 'right',
                    min: 75,
                    max: 105,
                    grid: { drawOnChartArea: false },
                    ticks: { color: '#05e3be', font: { family: 'Outfit' } }
                }
            },
            plugins: {
                legend: { labels: { color: '#f8fafc', font: { family: 'Outfit', weight: '600' } } }
            }
        }
    });
}

function appendPatientChartPoint(glucose, heartRate, spo2) {
    if (!patientLiveChart) return;
    
    const labels = patientLiveChart.data.labels;
    const gData = patientLiveChart.data.datasets[0].data;
    const hData = patientLiveChart.data.datasets[1].data;
    const oData = patientLiveChart.data.datasets[2].data;

    if (labels.length > 20) {
        labels.shift();
        gData.shift();
        hData.shift();
        oData.shift();
    }

    labels.push(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    gData.push(glucose);
    hData.push(heartRate);
    oData.push(spo2);

    patientLiveChart.update('none'); 
}

function initPatientHistoryChart() {
    const ctx = document.getElementById("chart-patient-history");
    if (!ctx) return;
    
    if (patientHistoryChart) { patientHistoryChart.destroy(); }

    const sData = db.find("sensorData", { patientId: "p_1" });
    const labels = sData.map(d => new Date(d.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })).slice(-15);
    const glucValues = sData.map(d => d.glucose).slice(-15);
    const hrValues = sData.map(d => d.heartRate).slice(-15);

    patientHistoryChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    type: 'line',
                    label: 'Avg Glucose Trend (mg/dL)',
                    data: glucValues,
                    borderColor: '#05e3be',
                    borderWidth: 2,
                    tension: 0.25,
                    fill: false
                },
                {
                    type: 'bar',
                    label: 'Avg Heart Rate (BPM)',
                    data: hrValues,
                    backgroundColor: 'rgba(255, 51, 68, 0.15)',
                    borderColor: 'rgba(255, 51, 68, 0.3)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { color: 'rgba(255, 255, 255, 0.03)' }, ticks: { color: '#94a3b8' } },
                y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#94a3b8' } }
            },
            plugins: {
                legend: { labels: { color: '#f8fafc' } }
            }
        }
    });

    let sum = 0;
    glucValues.forEach(v => sum += v);
    const avg = Math.round(sum / glucValues.length);
    document.getElementById("stats-avg-glucose").innerText = `${avg} mg/dL`;
    
    let varianceSum = 0;
    glucValues.forEach(v => varianceSum += Math.abs(v - avg));
    const variance = parseFloat((varianceSum / glucValues.length).toFixed(1));
    document.getElementById("stats-variance").innerText = `±${variance} mg/dL`;

    const activeAlerts = db.find("alerts", { patientId: "p_1" });
    document.getElementById("stats-hypo-count").innerText = `${activeAlerts.length} Episodes`;
}


// ==========================================
// 12. CLINIC PORTAL CONTROLLERS (Doctor)
// ==========================================

function renderDoctorPatientsList() {
    const list = document.getElementById("doctor-patients-list");
    if (!list) return;

    const patients = db.find("patients");
    list.innerHTML = patients.map(p => {
        const sData = db.find("sensorData", { patientId: p._id });
        const lastData = sData.length > 0 ? sData[sData.length - 1] : null;
        
        let risk = "No Data";
        let gluc = "--";
        let statusClass = "normal";

        if (lastData) {
            gluc = lastData.glucose;
            const pred = db.findOne("predictions", { sensorDataId: lastData._id });
            if (pred) {
                risk = pred.riskLevel;
                if (risk === "Moderate Risk") statusClass = "warning";
                else if (risk === "High Risk") statusClass = "danger";
            }
        }

        return `
            <div class="glass-card patient-card" onclick="openDoctorPatientFile('${p._id}')">
                <div class="patient-card-header">
                    <span class="patient-name">${p.name}</span>
                    <span class="vital-status ${statusClass}">${risk}</span>
                </div>
                <div style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:10px;">
                    <div>Glucose Index: <strong style="color:var(--accent-cyan);">${gluc} mg/dL</strong></div>
                    <div>Age: ${p.age} | Gender: ${p.gender}</div>
                </div>
                <div class="patient-vitals-summary">
                    <span>HR: ${lastData ? lastData.heartRate : '--'}</span>
                    <span>SpO2: ${lastData ? lastData.spo2 : '--'}%</span>
                    <span>GSR: ${lastData ? lastData.gsr : '--'}</span>
                    <span>Tremor: ${lastData ? lastData.tremorIndex : '--'}Hz</span>
                </div>
                <button class="btn btn-secondary btn-sm" style="width:100%; margin-top:14px;"><i class="fa-solid fa-folder-open"></i> Open Medical Record</button>
            </div>
        `;
    }).join("");
}

function openDoctorPatientFile(patientId) {
    const panel = document.getElementById("doctor-patient-detail");
    if (!panel) return;
    
    panel.style.display = "block";
    panel.scrollIntoView({ behavior: 'smooth' });

    const patient = db.findOne("patients", { _id: patientId });
    document.getElementById("doctor-detail-patient-name").innerText = `Patient Record: ${patient.name}`;
    document.getElementById("doctor-detail-patient-meta").innerText = `Patient ID: ${patient._id} | Age: ${patient.age} | Gender: ${patient.gender} | Weight: ${patient.weight || 70}kg | Last Carbs: ${patient.carbs || 60}g`;
    document.getElementById("doctor-rec-patient-id").value = patient._id;

    renderDoctorRecommendations(patientId);

    const sData = db.find("sensorData", { patientId: patientId });
    const lastData = sData.length > 0 ? sData[sData.length - 1] : simulatedVitals; 
    
    document.getElementById("det-val-glucose").innerText = lastData.glucose;
    document.getElementById("det-val-heartRate").innerText = lastData.heartRate;
    document.getElementById("det-val-skinTemperature").innerText = lastData.skinTemperature;
    document.getElementById("det-val-gsr").innerText = lastData.gsr;

    initDoctorDetailLiveChart(patientId);
}

function renderDoctorRecommendations(patientId) {
    const recs = db.find("recommendations", { patientId: patientId });
    const list = document.getElementById("doctor-recent-rec-list");
    if (!list) return;

    if (recs.length === 0) {
        list.innerHTML = `<div style="text-align:center; padding:10px; color:var(--text-muted); font-size:0.8rem;">No recommendations recorded.</div>`;
        return;
    }

    list.innerHTML = recs.reverse().map(r => `
        <div class="rec-box" style="padding:10px; font-size:0.85rem;">
            <div class="rec-meta" style="margin-bottom:2px;">${new Date(r.timestamp).toLocaleString()}</div>
            <div>${r.message}</div>
        </div>
    `).join("");
}

function handleDoctorSubmitRecommendation(event) {
    event.preventDefault();
    const patientId = document.getElementById("doctor-rec-patient-id").value;
    const msg = document.getElementById("doctor-rec-msg").value;

    db.insert("recommendations", {
        patientId,
        doctorId: "d_1",
        doctorName: currentSession.name,
        message: msg,
        timestamp: new Date().toISOString()
    });

    document.getElementById("doctor-rec-msg").value = "";
    logSystemEvent("success", `Clinical Recommendation transmitted to patient ${patientId}`);
    
    renderDoctorRecommendations(patientId);
    alert("Recommendation transmitted successfully.");
}

function initDoctorDetailLiveChart(patientId) {
    const ctx = document.getElementById("chart-doctor-detail-live");
    if (!ctx) return;

    if (doctorDetailLiveChart) { doctorDetailLiveChart.destroy(); }

    const sData = db.find("sensorData", { patientId: patientId }).slice(-15);
    const labels = sData.map(d => new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    const gluc = sData.map(d => d.glucose);
    const hr = sData.map(d => d.heartRate);

    doctorDetailLiveChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Glucose (mg/dL)',
                    data: gluc,
                    borderColor: '#05e3be',
                    borderWidth: 2,
                    tension: 0.3
                },
                {
                    label: 'Heart Rate (BPM)',
                    data: hr,
                    borderColor: '#ff3344',
                    borderWidth: 2,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { ticks: { color: '#94a3b8' } },
                y: { ticks: { color: '#94a3b8' } }
            },
            plugins: { legend: { labels: { color: '#f8fafc' } } }
        }
    });
}

function renderDoctorAlertsReview() {
    const list = document.getElementById("doctor-alerts-review-list");
    if (!list) return;

    const alerts = db.find("alerts");
    if (alerts.length === 0) {
        list.innerHTML = `<div style="text-align:center; padding:40px; color:var(--text-muted);"><i class="fa-solid fa-bell-slash" style="font-size:2rem; margin-bottom:10px;"></i><p>No health warning alerts archived.</p></div>`;
        return;
    }

    list.innerHTML = alerts.reverse().map(a => `
        <div class="alert-item severe">
            <div style="font-size:1.5rem; color:var(--danger);"><i class="fa-solid fa-triangle-exclamation"></i></div>
            <div class="alert-content">
                <h5>Hypoglycemia Event: ${a.patientName}</h5>
                <p>Telemetry index: Blood sugar dropped to <strong style="color:var(--accent-cyan);">${a.glucose} mg/dL</strong>.</p>
                <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:4px;">GPS Grid coordinates: ${a.gps.lat}, ${a.gps.lng}</div>
                <span class="alert-time">${new Date(a.timestamp).toLocaleString()}</span>
                <span style="margin-left:10px; text-transform:uppercase; font-size:0.7rem; font-weight:700; color:${a.status === 'active' ? 'var(--danger)' : 'var(--success)'};">${a.status}</span>
            </div>
        </div>
    `).join("");
}


// ==========================================
// 13. CAREGIVER PORTAL & LEAFLET MAPS
// ==========================================

function renderCaregiverDashboard() {
    if (!currentSession) return;
    
    const caregiver = db.findOne("caregivers", { userId: currentSession.sub });
    if (!caregiver) return;

    const patient = db.findOne("patients", { _id: caregiver.linkedPatientId });
    if (!patient) return;

    document.getElementById("caregiver-patient-name").innerText = patient.name;
    
    const sData = db.find("sensorData", { patientId: patient._id });
    const lastData = sData.length > 0 ? sData[sData.length - 1] : null;

    if (lastData) {
        document.getElementById("cg-val-glucose").innerText = `${lastData.glucose} mg/dL`;
        document.getElementById("cg-val-heartRate").innerText = `${lastData.heartRate} BPM (SpO2: ${lastData.spo2 || 98}%)`;
        document.getElementById("cg-val-skinTemperature").innerText = `${lastData.skinTemperature} °C`;
        document.getElementById("cg-val-gsr").innerText = `${lastData.gsr} Ω (Tremor: ${lastData.tremorIndex || 1.0}Hz)`;
        document.getElementById("cg-val-activity").innerText = `${lastData.activityLevel} (Meal Gap: ${patient.lastMealHours || 2}h)`;

        const pred = db.findOne("predictions", { sensorDataId: lastData._id });
        const riskBadg = document.getElementById("cg-status-risk");
        
        if (pred && riskBadg) {
            riskBadg.innerText = pred.riskLevel;
            if (pred.riskLevel === "Low Risk") riskBadg.className = "vital-status normal";
            else if (pred.riskLevel === "Moderate Risk") riskBadg.className = "vital-status warning";
            else riskBadg.className = "vital-status danger";
        }
    }

    const alerts = db.find("alerts", { patientId: patient._id });
    const alertsContainer = document.getElementById("caregiver-alerts-list");
    if (alertsContainer) {
        if (alerts.length === 0) {
            alertsContainer.innerHTML = `<div style="text-align:center; padding:10px; color:var(--text-muted); font-size:0.8rem;">No alert logs found.</div>`;
        } else {
            alertsContainer.innerHTML = alerts.reverse().map(a => `
                <div class="alert-item ${a.status === 'active' ? 'severe' : ''}" style="padding:10px; font-size:0.82rem;">
                    <div class="alert-content">
                        <strong>${a.riskLevel} (${a.glucose} mg/dL)</strong>
                        <p style="margin:2px 0;">${a.message}</p>
                        <span class="alert-time">${new Date(a.timestamp).toLocaleTimeString()}</span>
                    </div>
                </div>
            `).join("");
        }
    }

    const coordsText = document.getElementById("cg-gps-coords");
    if (coordsText) {
        coordsText.innerText = `${patient.emergencyGps.lat.toFixed(5)}, ${patient.emergencyGps.lng.toFixed(5)}`;
    }
}

function initCaregiverMap() {
    const mapEl = document.getElementById("caregiver-map");
    if (!mapEl || caregiverMapObj) return; 

    const caregiver = db.findOne("caregivers", { userId: currentSession.sub });
    const patient = db.findOne("patients", { _id: caregiver.linkedPatientId });
    const loc = patient.emergencyGps;

    caregiverMapObj = L.map('caregiver-map').setView([loc.lat, loc.lng], 15);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(caregiverMapObj);

    caregiverMapMarker = L.marker([loc.lat, loc.lng]).addTo(caregiverMapObj)
        .bindPopup(`<strong>Oliver Vance (Patient)</strong><br>Last vital status registered here.`)
        .openPopup();
}

function triggerMockGpsDrift() {
    const caregiver = db.findOne("caregivers", { userId: currentSession.sub });
    const patient = db.findOne("patients", { _id: caregiver.linkedPatientId });
    
    const driftLat = (Math.random() - 0.5) * 0.0015;
    const driftLng = (Math.random() - 0.5) * 0.0015;
    
    const newLat = patient.emergencyGps.lat + driftLat;
    const newLng = patient.emergencyGps.lng + driftLng;

    db.update("patients", { _id: patient._id }, { emergencyGps: { lat: newLat, lng: newLng } });
    logSystemEvent("info", `GPS Sync: Patient cellular transmitter drifted to [${newLat.toFixed(5)}, ${newLng.toFixed(5)}]`);

    if (caregiverMapObj && caregiverMapMarker) {
        const targetLatLng = new L.LatLng(newLat, newLng);
        caregiverMapMarker.setLatLng(targetLatLng);
        caregiverMapObj.panTo(targetLatLng);
    }
    
    renderCaregiverDashboard();
}


// ==========================================
// 14. ADMINISTRATIVE PORTAL CONTROLLERS
// ==========================================

function renderAdminUsers() {
    const tbody = document.getElementById("admin-users-table-body");
    if (!tbody) return;

    const users = db.find("users");
    tbody.innerHTML = users.map(u => `
        <tr>
            <td><strong>${u.name}</strong></td>
            <td>${u.email}</td>
            <td><span class="vital-status normal" style="background:rgba(255,255,255,0.05); text-transform:uppercase; font-size:0.75rem;">${u.role}</span></td>
            <td>${u.role === 'patient' ? 'Doctor, Caregiver' : u.role === 'doctor' ? '1 Clinic Panel' : 'None'}</td>
            <td>${new Date(u.createdAt).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="adminDeleteUser('${u._id}')" style="padding:4px 8px; color:var(--danger);"><i class="fa-solid fa-trash-can"></i> Delete</button>
            </td>
        </tr>
    `).join("");
}

function adminDeleteUser(userId) {
    if (userId === "u_adm_1") {
        alert("Action forbidden: Cannot delete master administrator account.");
        return;
    }
    if (confirm("Confirm permanent removal of this user profile and linked telemetry?")) {
        db.delete("users", { _id: userId });
        db.delete("patients", { userId });
        db.delete("doctors", { userId });
        logSystemEvent("warn", `Admin Action: Deleted User ID ${userId}`);
        renderAdminUsers();
    }
}

function openAdminCreateUserModal() {
    document.getElementById("admin-user-modal").classList.add("active");
}

function closeAdminCreateUserModal() {
    document.getElementById("admin-user-modal").classList.remove("active");
}

function handleAdminCreateUser(event) {
    event.preventDefault();
    const name = document.getElementById("adm-usr-name").value;
    const email = document.getElementById("adm-usr-email").value;
    const role = document.getElementById("adm-usr-role").value;

    const payload = JSON.stringify({ email, password: "password123", role, name });
    const response = apiGateway.handle("POST", "/api/auth/register", null, payload);

    if (response.status === 201) {
        closeAdminCreateUserModal();
        renderAdminUsers();
        alert(`Account created successfully. Default passcode: password123`);
    } else {
        alert(`Database execution failed: ${response.response.error}`);
    }
}

function renderAdminDevices() {
    const tbody = document.getElementById("admin-devices-table-body");
    if (!tbody) return;

    const patients = db.find("patients");
    tbody.innerHTML = patients.map(p => `
        <tr>
            <td><strong>${p.deviceName || 'Simulator Transmitter'}</strong></td>
            <td><code style="color:var(--warning);">${p.deviceMac || 'MOCK-SIM-GATT-13'}</code></td>
            <td>${p.name}</td>
            <td><span class="ble-badge ${bleConnected ? 'connected' : 'disconnected'}"><span class="pulse-dot"></span>${bleConnected ? 'Streaming' : 'Offline'}</span></td>
            <td>${new Date().toLocaleTimeString()}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="disconnectBle()"><i class="fa-solid fa-power-off"></i> Reset Connection</button>
            </td>
        </tr>
    `).join("");
}

function inspectDbCollection(collection, btn) {
    activeCollection = collection;
    
    if (btn) {
        document.querySelectorAll("#admin-tab-admin-database button").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
    }

    const consoleLabel = document.getElementById("admin-db-collection-lbl");
    if (consoleLabel) consoleLabel.innerText = collection;

    const result = db.find(collection);
    const consoleBody = document.getElementById("admin-db-console");
    if (consoleBody) {
        consoleBody.innerText = JSON.stringify(result, null, 2);
    }
}


// ==========================================
// 15. SYSTEM LOGGING UTILITIES
// ==========================================

const systemLogData = [];

function logSystemEvent(type, message) {
    const entry = {
        timestamp: new Date().toISOString(),
        type, 
        message
    };
    
    systemLogData.push(entry);
    if (systemLogData.length > 100) systemLogData.shift();

    const consoleEl = document.getElementById("admin-logs-console");
    if (consoleEl) {
        const logLine = document.createElement("div");
        logLine.className = `log-entry ${type}`;
        logLine.innerHTML = `<span style="color:var(--text-muted);">${new Date(entry.timestamp).toLocaleTimeString()}</span> [${type.toUpperCase()}] ${message}`;
        consoleEl.appendChild(logLine);
        consoleEl.scrollTop = consoleEl.scrollHeight;
    }
}

function renderAdminLogs() {
    const consoleEl = document.getElementById("admin-logs-console");
    if (!consoleEl) return;

    consoleEl.innerHTML = systemLogData.map(entry => `
        <div class="log-entry ${entry.type}">
            <span style="color:var(--text-muted);">${new Date(entry.timestamp).toLocaleTimeString()}</span> [${entry.type.toUpperCase()}] ${entry.message}
        </div>
    `).join("");
    consoleEl.scrollTop = consoleEl.scrollHeight;
}

function clearSystemLogs() {
    systemLogData.length = 0;
    renderAdminLogs();
}


// ==========================================
// 16. API EXPLORER / DEVELOPMENT SANDBOX
// ==========================================

function initApiSandbox() {
    const authHeader = document.getElementById("api-sandbox-jwt-header");
    if (authHeader) {
        if (currentSession) {
            authHeader.innerText = `Bearer ${currentSession.token.slice(0, 16)}... (Signed)`;
            authHeader.style.color = "var(--success)";
        } else {
            authHeader.innerText = "Bearer <Unauthenticated>";
            authHeader.style.color = "var(--warning)";
        }
    }
    
    handleApiRouteSelected();
}

function handleApiMethodChange() {
}

const apiRoutePayloads = {
    "/api/auth/register": {
        email: "newuser@hypoguard.health",
        password: "password123",
        name: "Doctor Watson",
        role: "doctor"
    },
    "/api/auth/login": {
        email: "doctor@hypoguard.health",
        password: "doctor123"
    },
    "/api/sensor/upload": {
        heartRate: 110,
        skinTemperature: 35.8,
        gsr: 650,
        spo2: 92,
        tremorIndex: 7.2,
        activityLevel: "Low",
        glucose: 52
    },
    "/api/patient/context": {
        weight: 75,
        carbs: 15,
        activityDuration: 60,
        lastMealHours: 5
    },
    "/api/devices/register": {
        deviceName: "HypoBand Wearable",
        mac: "AA:BB:CC:DD:EE:FF"
    },
    "/api/alerts/active": null
};

function handleApiRouteSelected() {
    const route = document.getElementById("api-endpoint").value;
    const bodyGroup = document.getElementById("api-body-group");
    const bodyText = document.getElementById("api-body");
    const methodSelect = document.getElementById("api-method");

    if (route === "/api/alerts/active") {
        methodSelect.value = "GET";
        bodyGroup.style.display = "none";
    } else {
        methodSelect.value = "POST";
        bodyGroup.style.display = "flex";
        bodyText.value = JSON.stringify(apiRoutePayloads[route], null, 2);
    }
}

function handleApiSandboxSend(event) {
    event.preventDefault();
    const method = document.getElementById("api-method").value;
    const route = document.getElementById("api-endpoint").value;
    const body = document.getElementById("api-body").value;
    
    const headers = {
        "Content-Type": "application/json"
    };

    if (currentSession) {
        headers["Authorization"] = `Bearer ${currentSession.token}`;
    }

    const payload = method === "GET" ? null : body;
    
    const start = performance.now();
    const result = apiGateway.handle(method, route, headers, payload);
    const end = performance.now();
    
    const statusVal = document.getElementById("api-response-status");
    const latencyVal = document.getElementById("api-response-latency");
    const responseBody = document.getElementById("api-response-body");

    if (statusVal) {
        statusVal.innerText = result.status;
        statusVal.style.color = result.status >= 400 ? "var(--danger)" : "var(--success)";
    }
    if (latencyVal) latencyVal.innerText = `${Math.round(end - start)}ms`;
    if (responseBody) responseBody.innerText = JSON.stringify(result.response, null, 2);

    if (currentSession && currentSession.role === "admin") {
        inspectDbCollection(activeCollection);
    }
}


// ==========================================
// 17. ANALYTICS PDF & CSV EXPORTS
// ==========================================

function exportDataCSV() {
    const sensorRecords = db.find("sensorData", { patientId: "p_1" });
    if (sensorRecords.length === 0) {
        alert("No sensor telemetry indexed for export.");
        return;
    }

    let csv = "Timestamp,Glucose (mg/dL),Heart Rate (BPM),Skin Temp (C),GSR (Ohms),SpO2 (%),Tremor Index (Hz),Activity Level\n";
    
    sensorRecords.forEach(r => {
        csv += `${r.timestamp},${r.glucose},${r.heartRate},${r.skinTemperature},${r.gsr},${r.spo2 || 98},${r.tremorIndex || 1.0},${r.activityLevel}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `HypoGuard_Telemetry_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    logSystemEvent("success", "Analytics CSV Report exported successfully.");
}

function exportDataPDF() {
    window.print();
    logSystemEvent("success", "Analytics PDF Report print stylesheet compiled.");
}


// ==========================================
// 18. APPLICATION INITIALIZATION
// ==========================================

window.addEventListener("DOMContentLoaded", () => {
    initDb();
    
    logSystemEvent("success", "HypoGuard CDSS diagnostic module online. Version 1.1.0");
    logSystemEvent("info", "MongoDB Collections loaded into LocalStorage browser node.");
    logSystemEvent("info", "Web Bluetooth transceiver listener initialized.");

    // PWA Service Worker Registration
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(reg => {
                logSystemEvent("success", "PWA Service Worker registered successfully.");
            })
            .catch(err => {
                console.error("Service Worker registration failed:", err);
            });
    }

    const hash = window.location.hash.substring(1);
    if (hash === "api") navigateTo("api-explorer");
    else navigateTo("landing");
});
