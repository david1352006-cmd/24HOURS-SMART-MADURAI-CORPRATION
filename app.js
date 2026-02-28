// Global State
let currentLang = 'en';
let userData = {};

// Initialization and Routing
document.addEventListener('DOMContentLoaded', () => {
    // Splash screen logic
    setTimeout(() => {
        const hasUserData = localStorage.getItem('gcmsUser');
        if (hasUserData) {
            userData = JSON.parse(hasUserData);
            currentLang = userData.language || 'en';
            applyTranslations(currentLang);
            navigate('complaint-page');
        } else {
            navigate('language-page');
        }
    }, 1000); // 1.0 seconds simple loading animation

    // Setup Event Listeners
    setupValidation();
    setupFileInputs();
    setupGeolocation();
    setupTracking();
});

// Single Page Application Router
window.navigate = function (pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
        page.classList.add('hidden');
    });

    // Show requested page with fade animation
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.remove('hidden');
        targetPage.classList.add('active');
        window.scrollTo(0, 0);
    }

    // Auto-load complaint history when navigating to history page
    if (pageId === 'history-page') {
        loadHistory();
    }
}

// i18n Translation logic
window.setLanguage = function (lang) {
    currentLang = lang;
    applyTranslations(lang);
    navigate('register-page');
}

function applyTranslations(lang) {
    const dict = translations[lang];
    if (!dict) return;

    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        if (dict[key]) {
            element.textContent = dict[key];
        }
    });

    const translateInput = (id, key) => {
        const el = document.getElementById(id);
        if (el && dict[key]) el.placeholder = dict[key];
    };
}

// Form Validation & Logic
function setupValidation() {
    // 1. Registration Form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            let isValid = true;

            // Name
            const nameEl = document.getElementById('fullName');
            const nameError = document.getElementById('nameError');
            if (!nameEl.value.trim()) {
                nameError.style.display = 'block';
                nameEl.classList.add('invalid');
                isValid = false;
            } else {
                nameError.style.display = 'none';
                nameEl.classList.remove('invalid');
            }

            // Mobile (10 digits)
            const mobileEl = document.getElementById('mobileNumber');
            const mobileError = document.getElementById('mobileError');
            const mobilePattern = /^[0-9]{10}$/;
            if (!mobilePattern.test(mobileEl.value)) {
                mobileError.style.display = 'block';
                mobileEl.classList.add('invalid');
                isValid = false;
            } else {
                mobileError.style.display = 'none';
                mobileEl.classList.remove('invalid');
            }

            // Address
            const addrEl = document.getElementById('address');
            const addrError = document.getElementById('addressError');
            if (!addrEl.value.trim()) {
                addrError.style.display = 'block';
                addrEl.classList.add('invalid');
                isValid = false;
            } else {
                addrError.style.display = 'none';
                addrEl.classList.remove('invalid');
            }

            if (isValid) {
                // Save user data
                userData = {
                    name: nameEl.value,
                    mobile: mobileEl.value,
                    address: addrEl.value,
                    language: currentLang
                };
                localStorage.setItem('gcmsUser', JSON.stringify(userData));
                navigate('complaint-page');
            }
        });
    }

    // 2. Complaint Form
    const complaintForm = document.getElementById('complaintForm');
    if (complaintForm) {
        complaintForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            let isValid = true;

            // Image (check both camera and gallery)
            const imgInput = document.getElementById('imageUpload');
            const camInput = document.getElementById('cameraCapture');
            const imgError = document.getElementById('imageError');
            const hasImage = (imgInput && imgInput.files.length > 0) || (camInput && camInput.files.length > 0);
            if (!hasImage) {
                imgError.style.display = 'block';
                isValid = false;
            } else {
                imgError.style.display = 'none';
            }

            // Description
            const descEl = document.getElementById('description');
            const descError = document.getElementById('descError');
            if (!descEl.value.trim()) {
                descError.style.display = 'block';
                descEl.classList.add('invalid');
                isValid = false;
            } else {
                descError.style.display = 'none';
                descEl.classList.remove('invalid');
            }

            // Location
            const locEl = document.getElementById('location');
            const locError = document.getElementById('locError');
            if (!locEl.value.trim()) {
                locError.style.display = 'block';
                locEl.classList.add('invalid');
                isValid = false;
            } else {
                locError.style.display = 'none';
                locEl.classList.remove('invalid');
            }

            if (isValid) {
                const submitBtn = complaintForm.querySelector('button[type="submit"]');
                const originalText = submitBtn.textContent;
                submitBtn.disabled = true;
                submitBtn.textContent = 'Uploading details, please wait...';

                try {
                    // Import Firebase services (no Storage needed)
                    const { db } = await import('./firebase-config.js');
                    const { collection, addDoc } = await import("https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js");

                    // Convert Image to Base64 (from camera or gallery)
                    const activeImgInput = (camInput && camInput.files.length > 0) ? camInput : imgInput;
                    const imageFile = activeImgInput.files[0];
                    const imageBase64 = await fileToBase64(imageFile);

                    // Convert Video to Base64 (Optional)
                    const videoInput = document.getElementById('videoUpload');
                    let videoBase64 = "";
                    if (videoInput.files.length > 0) {
                        const videoFile = videoInput.files[0];
                        if (videoFile.size > 1 * 1024 * 1024) {
                            alert("Video is too large for storage. Please keep videos under 1MB or skip the video.");
                            submitBtn.disabled = false;
                            submitBtn.textContent = originalText;
                            return;
                        }
                        videoBase64 = await fileToBase64(videoFile);
                    }

                    // Generate a custom short ID for UI
                    const shortId = generateComplaintId();

                    // Save Complaint to Firestore (with Base64 media)
                    await addDoc(collection(db, "complaints"), {
                        ticket_id: shortId,
                        user_name: userData.name,
                        mobile: userData.mobile,
                        address: userData.address,
                        location: locEl.value,
                        description: descEl.value,
                        image_url: imageBase64,
                        video_url: videoBase64,
                        status: "Pending",
                        submit_time: new Date().toISOString()
                    });

                    document.getElementById('displayComplaintId').textContent = shortId;

                    // Clear form
                    complaintForm.reset();
                    document.getElementById('imagePreview').classList.add('hidden');
                    document.getElementById('videoPreview').classList.add('hidden');

                    navigate('confirmation-page');
                } catch (error) {
                    console.error("Error submitting complaint: ", error);
                    alert("Failed to submit complaint. Check console for details.");
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            }
        });
    }
}

// File Upload Previews & Size Limits (Max 1MB for Base64 storage)
function setupFileInputs() {
    const MAX_SIZE = 1 * 1024 * 1024; // 1MB (Firestore doc limit)
    const sizeErrorEl = document.getElementById('fileSizeError');
    const imgPreview = document.getElementById('imagePreview');

    // Shared image handler for both camera and gallery
    function handleImageSelect(inputEl) {
        if (!inputEl) return;
        inputEl.addEventListener('change', function () {
            sizeErrorEl.style.display = 'none';

            if (this.files && this.files[0]) {
                const file = this.files[0];

                if (file.size > MAX_SIZE) {
                    sizeErrorEl.style.display = 'block';
                    this.value = '';
                    imgPreview.classList.add('hidden');
                    return;
                }

                // Clear the other input
                const otherId = this.id === 'cameraCapture' ? 'imageUpload' : 'cameraCapture';
                const otherInput = document.getElementById(otherId);
                if (otherInput) otherInput.value = '';

                const reader = new FileReader();
                reader.onload = function (e) {
                    imgPreview.src = e.target.result;
                    imgPreview.classList.remove('hidden');
                }
                reader.readAsDataURL(file);
            }
        });
    }

    // Camera Capture
    handleImageSelect(document.getElementById('cameraCapture'));
    // Gallery Upload
    handleImageSelect(document.getElementById('imageUpload'));

    // Video Upload
    const videoInput = document.getElementById('videoUpload');
    const videoPreview = document.getElementById('videoPreview');
    if (!videoInput) return;
    const vidUi = videoInput.nextElementSibling;

    videoInput.addEventListener('change', function () {
        sizeErrorEl.style.display = 'none';

        if (this.files && this.files[0]) {
            const file = this.files[0];

            if (file.size > MAX_SIZE) {
                sizeErrorEl.style.display = 'block';
                this.value = ''; // Reset
                videoPreview.classList.add('hidden');
                return;
            }

            vidUi.textContent = file.name;
            const fileURL = URL.createObjectURL(file);
            videoPreview.src = fileURL;
            videoPreview.classList.remove('hidden');
        }
    });
}

// Geolocation Handling
function setupGeolocation() {
    const locBtn = document.getElementById('getLocationBtn');
    const locInput = document.getElementById('location');

    if (locBtn && navigator.geolocation) {
        locBtn.addEventListener('click', () => {
            locBtn.textContent = '...';
            locBtn.disabled = true;

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    locInput.value = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}`;
                    locBtn.textContent = dictText('auto_detect');
                    locBtn.disabled = false;
                    locInput.classList.remove('invalid');
                    document.getElementById('locError').style.display = 'none';
                },
                (error) => {
                    alert('Unable to retrieve your location. Please enter manually.');
                    locBtn.textContent = dictText('auto_detect');
                    locBtn.disabled = false;
                }
            );
        });
    }
}

// Utility
function generateComplaintId() {
    const prefix = "GCMS";
    const year = new Date().getFullYear().toString().substr(-2);
    const random = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${year}-${random}`;
}

function dictText(key) {
    if (typeof translations === 'undefined') return key;
    return translations[currentLang] ? (translations[currentLang][key] || key) : key;
}

// Complaint Tracking
function setupTracking() {
    const trackBtn = document.getElementById('trackBtn');
    const trackInput = document.getElementById('trackId');
    if (!trackBtn) return;

    trackBtn.addEventListener('click', async () => {
        const ticketId = trackInput.value.trim().toUpperCase();
        const trackError = document.getElementById('trackError');
        const trackResult = document.getElementById('trackResult');
        const trackNotFound = document.getElementById('trackNotFound');

        // Reset
        trackResult.classList.add('hidden');
        trackNotFound.classList.add('hidden');
        trackError.style.display = 'none';

        if (!ticketId) {
            trackError.style.display = 'block';
            return;
        }

        trackBtn.disabled = true;
        trackBtn.textContent = '...';

        try {
            const { db } = await import('./firebase-config.js');
            const { collection, getDocs, query, where } = await import("https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js");

            const q = query(collection(db, "complaints"), where("ticket_id", "==", ticketId));
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                trackNotFound.classList.remove('hidden');
            } else {
                const complaint = snapshot.docs[0].data();
                updateTrackingUI(complaint);
                trackResult.classList.remove('hidden');
            }
        } catch (error) {
            console.error("Error tracking complaint:", error);
            alert("Error tracking complaint. Please try again.");
        } finally {
            trackBtn.disabled = false;
            trackBtn.textContent = dictText('track_btn');
        }
    });

    // Allow Enter key to trigger search
    if (trackInput) {
        trackInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') trackBtn.click();
        });
    }
}

function updateTrackingUI(complaint) {
    const status = complaint.status;

    // Reset all steps
    ['step-pending', 'step-inprogress', 'step-completed'].forEach(id => {
        const el = document.getElementById(id);
        el.classList.remove('active', 'done');
    });
    ['line-1', 'line-2'].forEach(id => {
        document.getElementById(id).classList.remove('done');
    });

    // Update steps based on status
    if (status === 'Pending') {
        document.getElementById('step-pending').classList.add('active');
    } else if (status === 'In Progress') {
        document.getElementById('step-pending').classList.add('done');
        document.getElementById('line-1').classList.add('done');
        document.getElementById('step-inprogress').classList.add('active');
    } else if (status === 'Completed') {
        document.getElementById('step-pending').classList.add('done');
        document.getElementById('line-1').classList.add('done');
        document.getElementById('step-inprogress').classList.add('done');
        document.getElementById('line-2').classList.add('done');
        document.getElementById('step-completed').classList.add('done');
    }

    // Update complaint details
    const submitDate = new Date(complaint.submit_time);
    const detailsDiv = document.getElementById('trackDetails');
    detailsDiv.innerHTML = `
        <div class="track-detail-row">
            <span class="track-detail-label">Complaint ID</span>
            <span class="track-detail-value">${complaint.ticket_id}</span>
        </div>
        <div class="track-detail-row">
            <span class="track-detail-label">Status</span>
            <span class="track-detail-value" style="font-weight: 700; color: ${status === 'Pending' ? '#FF9800' :
            status === 'In Progress' ? '#1976D2' : '#28A745'
        };">${status}</span>
        </div>
        <div class="track-detail-row">
            <span class="track-detail-label">Location</span>
            <span class="track-detail-value">${complaint.location || 'N/A'}</span>
        </div>
        <div class="track-detail-row">
            <span class="track-detail-label">Description</span>
            <span class="track-detail-value">${complaint.description || 'N/A'}</span>
        </div>
        <div class="track-detail-row">
            <span class="track-detail-label">Submitted</span>
            <span class="track-detail-value">${submitDate.toLocaleString()}</span>
        </div>
    `;
}

// Complaint History
async function loadHistory() {
    const historyLoading = document.getElementById('historyLoading');
    const historyEmpty = document.getElementById('historyEmpty');
    const historyList = document.getElementById('historyList');

    if (!historyLoading || !historyList) return;

    // Show loading, hide others
    historyLoading.style.display = 'block';
    historyEmpty.classList.add('hidden');
    historyList.classList.add('hidden');

    try {
        const { db } = await import('./firebase-config.js');
        const { collection, getDocs, query, where, orderBy } = await import("https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js");

        // Get complaints for this user by mobile number
        const userMobile = userData.mobile;
        if (!userMobile) {
            historyLoading.style.display = 'none';
            historyEmpty.classList.remove('hidden');
            return;
        }

        const q = query(
            collection(db, "complaints"),
            where("mobile", "==", userMobile)
        );
        const snapshot = await getDocs(q);

        historyLoading.style.display = 'none';

        if (snapshot.empty) {
            historyEmpty.classList.remove('hidden');
            return;
        }

        // Sort by submit_time (newest first)
        const complaints = [];
        snapshot.forEach(doc => complaints.push(doc.data()));
        complaints.sort((a, b) => new Date(b.submit_time) - new Date(a.submit_time));

        // Build history cards
        let html = '';
        complaints.forEach(c => {
            const date = new Date(c.submit_time);
            const statusClass = c.status === 'Pending' ? 'pending' :
                c.status === 'In Progress' ? 'inprogress' : 'completed';

            const imgTag = c.image_url && c.image_url.startsWith('data:') ?
                `<img class="history-card-image" src="${c.image_url}" alt="Complaint">` : '';

            html += `
                <div class="history-card" onclick="document.getElementById('trackId').value='${c.ticket_id}'; navigate('track-page'); document.getElementById('trackBtn').click();">
                    ${imgTag}
                    <div class="history-card-header">
                        <span class="history-card-id">${c.ticket_id}</span>
                        <span class="history-status-badge ${statusClass}">${c.status}</span>
                    </div>
                    <div class="history-card-body">
                        <div class="location">📍 ${c.location || 'Unknown'}</div>
                        <div>${(c.description || '').substring(0, 80)}${(c.description || '').length > 80 ? '...' : ''}</div>
                    </div>
                    <div class="history-card-time">🕐 ${date.toLocaleString()}</div>
                </div>
            `;
        });

        historyList.innerHTML = html;
        historyList.classList.remove('hidden');

    } catch (error) {
        console.error("Error loading history:", error);
        historyLoading.style.display = 'none';
        historyList.innerHTML = '<div class="card" style="text-align:center; padding:1.5rem; color: var(--error-color);">Failed to load complaints. Please try again.</div>';
        historyList.classList.remove('hidden');
    }
}
// Convert a File object to a Base64 data URL string
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
}
