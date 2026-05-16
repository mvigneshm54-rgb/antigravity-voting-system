// script.js
const initData = () => {
    if (!localStorage.getItem('vote_candidates')) {
        const defaultCandidates = [
            { id: 1, name: 'Alexandra Hamilton', party: 'Progressive Vision Party' },
            { id: 2, name: 'Marcus Rodriguez', party: 'Global Harmony Alliance' },
            { id: 3, name: 'Elena Sharma', party: 'Technology Forward Coalition' }
        ];
        localStorage.setItem('vote_candidates', JSON.stringify(defaultCandidates));
    }
    if (!localStorage.getItem('vote_records')) {
        localStorage.setItem('vote_records', JSON.stringify([]));
    }
};

initData();

const getCandidates = () => JSON.parse(localStorage.getItem('vote_candidates'));
const getVotes = () => JSON.parse(localStorage.getItem('vote_records'));

const showToast = (message, type = 'success') => {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-icon">
            <i class="ri-${type === 'success' ? 'checkbox-circle' : 'error-warning'}-fill"></i>
        </div>
        <div class="toast-message">${message}</div>
        <button class="toast-close" onclick="this.parentElement.remove()"><i class="ri-close-line"></i></button>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
};

// Routing & Logic Execution
document.addEventListener('DOMContentLoaded', () => {
    const isDashboard = window.location.pathname.includes('dashboard.html');
    const isLogin = window.location.pathname.includes('admin.html');
    const isIndex = !isDashboard && !isLogin;

    // ----- Index Logic -----
    if (isIndex && document.getElementById('voteForm')) {
        const candidateContainer = document.getElementById('candidatesList');
        const candidates = getCandidates();
        let html = '';
        candidates.forEach(c => {
            html += `
            <label class="candidate-card-radio">
                <input type="radio" name="candidate_id" value="${c.id}" required>
                <div class="candidate-info">
                    <div class="avatar">${c.name.charAt(0)}</div>
                    <div class="details">
                        <div class="candidate-name">${c.name}</div>
                        <div class="candidate-party">${c.party}</div>
                    </div>
                    <div class="selection-indicator"><i class="ri-check-line"></i></div>
                </div>
            </label>
            `;
        });
        candidateContainer.innerHTML = html;

        document.getElementById('voteForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value.trim();
            const aadhaar = document.getElementById('aadhaar').value.trim();
            const candidate_id = document.querySelector('input[name="candidate_id"]:checked').value;

            if (aadhaar.length !== 12 || isNaN(aadhaar)) {
                showToast('Aadhaar must be exactly 12 digits.', 'error');
                return;
            }

            const votes = getVotes();
            if (votes.find(v => v.aadhaar === aadhaar)) {
                showToast('This Aadhaar number has already voted!', 'error');
                return;
            }

            votes.push({
                id: Date.now(),
                name,
                aadhaar,
                candidate_id: parseInt(candidate_id)
            });
            localStorage.setItem('vote_records', JSON.stringify(votes));
            showToast('Vote successfully submitted securely!', 'success');
            document.getElementById('voteForm').reset();
        });
    }

    // ----- Admin Login Logic -----
    if (isLogin && document.getElementById('loginForm')) {
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const user = document.getElementById('username').value.trim();
            const pass = document.getElementById('password').value.trim();
            if (user === 'admin' && pass === 'admin123') {
                sessionStorage.setItem('isAdmin', 'true');
                window.location.href = 'dashboard.html';
            } else {
                showToast('Invalid admin credentials!', 'error');
            }
        });
    }

    // ----- Dashboard Logic -----
    if (isDashboard) {
        if (sessionStorage.getItem('isAdmin') !== 'true') {
            window.location.href = 'admin.html';
            return;
        }

        const logoutBtn = document.getElementById('logoutBtn');
        if(logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                sessionStorage.removeItem('isAdmin');
                window.location.href = 'index.html';
            });
        }

        const renderDashboard = () => {
            const candidates = getCandidates();
            const votes = getVotes();
            const tbody = document.getElementById('candidateTableBody');
            const totalVotesEl = document.getElementById('totalVotesCount');
            const resultsContainer = document.getElementById('resultsContainer');

            totalVotesEl.textContent = `${votes.length} Returns Processed`;

            // Render Candidates Table
            if (candidates.length === 0) {
                tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4">No candidates registered.</td></tr>`;
            } else {
                tbody.innerHTML = candidates.map(c => `
                    <tr>
                        <td class="text-dim">#${c.id}</td>
                        <td class="font-medium">${c.name}</td>
                        <td><span class="tag">${c.party}</span></td>
                        <td class="text-right action-cells">
                            <button class="action-btn edit" onclick="window.openEditModal(${c.id}, '${c.name}', '${c.party}')" title="Edit">
                                <i class="ri-edit-2-line"></i>
                            </button>
                            <button class="action-btn delete" onclick="window.deleteCandidate(${c.id})" title="Delete">
                                <i class="ri-delete-bin-line"></i>
                            </button>
                        </td>
                    </tr>
                `).join('');
            }

            // Render Results
            if (votes.length === 0) {
                resultsContainer.innerHTML = '<p class="text-dim text-center py-4">Awaiting first ballot returns...</p>';
            } else {
                // Calculate votes per candidate
                const results = candidates.map(c => {
                    const count = votes.filter(v => v.candidate_id === c.id).length;
                    return { ...c, count };
                }).sort((a,b) => b.count - a.count);

                resultsContainer.innerHTML = results.map(r => {
                    const percentage = votes.length > 0 ? ((r.count / votes.length) * 100).toFixed(1) : 0;
                    return `
                    <div class="result-bar-group">
                        <div class="result-info">
                            <span class="res-name">${r.name} (${r.party})</span>
                            <span class="res-count">${r.count} votes <span class="text-dim">(${percentage}%)</span></span>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${percentage}%;"></div>
                        </div>
                    </div>
                    `;
                }).join('');
            }
        };

        renderDashboard();

        // Modals Logic
        window.openEditModal = (id, name, party) => {
            document.getElementById('editId').value = id;
            document.getElementById('editName').value = name;
            document.getElementById('editParty').value = party;
            document.getElementById('editCandidateModal').classList.add('active');
        };

        window.deleteCandidate = (id) => {
            if(confirm('Are you sure? This will delete the candidate and orphan their votes.')) {
                let candidates = getCandidates();
                candidates = candidates.filter(c => c.id !== id);
                localStorage.setItem('vote_candidates', JSON.stringify(candidates));
                showToast('Candidate deleted.', 'success');
                renderDashboard();
            }
        };

        // Add
        document.getElementById('addForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('addName').value.trim();
            const party = document.getElementById('addParty').value.trim();
            const candidates = getCandidates();
            candidates.push({ id: Date.now(), name, party });
            localStorage.setItem('vote_candidates', JSON.stringify(candidates));
            showToast('Candidate Registered Successfully', 'success');
            document.getElementById('addCandidateModal').classList.remove('active');
            e.target.reset();
            renderDashboard();
        });

        // Edit
        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const id = parseInt(document.getElementById('editId').value);
            const name = document.getElementById('editName').value.trim();
            const party = document.getElementById('editParty').value.trim();
            
            const candidates = getCandidates();
            const index = candidates.findIndex(c => c.id === id);
            if(index !== -1) {
                candidates[index].name = name;
                candidates[index].party = party;
                localStorage.setItem('vote_candidates', JSON.stringify(candidates));
                showToast('Candidate Updated Successfully', 'success');
                document.getElementById('editCandidateModal').classList.remove('active');
                renderDashboard();
            }
        });

        // Close on outside click
        window.onclick = function(event) {
            if (event.target.classList.contains('modal')) {
                event.target.classList.remove('active');
            }
        }
    }
});
