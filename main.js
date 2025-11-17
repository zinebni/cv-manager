// Configuration de l'API - Force l'utilisation de JSON Server
let API_URL = 'http://localhost:3000/cvs'; 
let useLocalStorage = false; // permet de stocker les données dans le navigateur local et de les récupérer lorsque l'utilisateur recharge la page
let allCVs = []; //recupere tous les CVs de la base de données JSON Server var estremplie dans la fonction3 loadCVs()
let filteredCVs = []; //recupere les CVs affichés dans la grille en fonction des filtres || var est remplie dans la fonction3 loadCVs()
let selectedFile = null; //recupere le fichier CV selectionné par l'utilisateur || var est remplie dans la fonction1 setupFileInput()

// Essayer de se connecter à JSON Server
async function initAPI() {
    try {
        const response = await fetch(API_URL);
        if (response.ok) {
            console.log('✅ JSON Server connecté');
            return;
        }
    } catch (e) {
        console.log('⚠️ JSON Server non disponible, vérifiez que le serveur est démarré');
    }
}

// Initialisation de l'application lorsque la page est chargée : on initialise l'API, on charge les CVs, on configure le fichier input et on recharge les CVs toutes les 5 secondes
document.addEventListener('DOMContentLoaded', async () => {
    await initAPI(); //essayer de se connecter à JSON Server
    loadCVs(); // fonction3 charger les CVs de la base de données JSON Server
    setupFileInput(); //fonction1 qui configure le fichier input pour permettre à l'utilisateur de sélectionner un fichier CV
    setInterval(loadCVs, 5000); //recharger les CVs toutes les 5 secondes
});

//fonction1 comporte fonction2 :  Gestion du fichier input pour permettre à l'utilisateur de sélectionner un fichier CV
function setupFileInput() {
    const fileInput = document.getElementById('cvFile');
    const uploadArea = document.getElementById('uploadArea');

    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        handleFileSelect(e.target.files[0]);   //fonction2 qui gère la sélection du fichier CV
    });

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFileSelect(e.dataTransfer.files[0]);
            const fileInputEl = document.getElementById('cvFile');
            fileInputEl.files = e.dataTransfer.files;
        }
    });
}
//fonction2 qui gère la sélection du fichier CV
function handleFileSelect(file) {
    const fileInfo = document.getElementById('fileInfo'); //recupere l'élément HTML avec l'id 'fileInfo' ou sera affiché le nom et la taille du fichier CV selectionné
    const fileInfoText = document.getElementById('fileInfoText'); //recupere l'élément HTML avec l'id 'fileInfoText' ou sera affiché le nom et la taille du fichier CV selectionné
    if (file && (file.type === 'application/pdf' || file.type.includes('word') || file.type.includes('document'))) {
        selectedFile = file; //stocke le fichier CV selectionné dans la variable selectedFile
        const fileName = file.name;
        const fileSize = (file.size / 1024 / 1024).toFixed(2);
        fileInfoText.textContent = `${fileName} (${fileSize} MB)`;
        fileInfo.classList.add('show'); //affiche le nom et la taille du fichier CV selectionné dans l'élément HTML avec l'id 'fileInfo'
    }
}

//fonction3 : Charger tous les CVs de la base de données JSON Server
async function loadCVs() {
    try {
        const response = await fetch(API_URL); //effectue une requête GET à l'URL de l'API JSON Server
        if (!response.ok) throw new Error('Erreur réseau');
        allCVs = await response.json(); //convertit la réponse en JSON et la stocke dans la variable allCVs
        filteredCVs = [...allCVs];
        updateDomains(); //met à jour la liste des domaines
        updateStats(); //met à jour les statistiques de la page d'accueil affichées dans le header
        renderCVs(filteredCVs); //affiche les CVs dans la grille
    } catch (error) {
        console.error('Erreur lors du chargement:', error);
        showToast('Erreur de connexion - Vérifiez que JSON Server est démarré', 'error');
    }
}

// Mettre à jour la liste des domaines
function updateDomains() {
    const domains = [...new Set(allCVs.map(cv => cv.domaine))];//maper la liste des cv pour ne pas avoir de doublons et la convertir en tableau gras a new Set(...) → transforme ce tableau en ensemble unique, donc tous les doublons sont automatiquement supprimés.
    const select = document.getElementById('filterDomain');//recupere l'élément HTML avec l'id 'filterDomain' ou sera affiché la liste des domaines
    const current = select.value;//recupere la valeur du select
    select.innerHTML = '<option value="">Tous les domaines</option>';
    domains.forEach(d => {//maper la liste des domaines pour afficher les domaines dans le select
        select.innerHTML += `<option value="${d}">${d}</option>`;
    });
    select.value = current;//met à jour la valeur du select avec la valeur courante
}

// Mettre à jour les statistiques de la page d'accueil affichées dans le header
function updateStats() {
    const total = allCVs.length;
    const qualified = allCVs.filter(cv => cv.status === 'qualifié').length;
    const pending = allCVs.filter(cv => cv.status === 'en-attente').length;
    document.getElementById('totalCount').textContent = total;
    document.getElementById('qualifiedCount').textContent = qualified;
    document.getElementById('pendingCount').textContent = pending;
}

//metre a jour la liste des CVs affichés en fonction des filtres
function applyFilters() {
    const nameFilter = document.getElementById('filterName').value.toLowerCase(); //nom du condidat
    const domainFilter = document.getElementById('filterDomain').value; //domaine du cv
    const statusFilter = document.getElementById('filterStatus').value; //statut du cv
    const keywordFilter = document.getElementById('filterKeywords').value.toLowerCase(); //keywords du cv

    filteredCVs = allCVs.filter(cv => {
        const nameMatch = cv.nom.toLowerCase().includes(nameFilter);//includes() vérifie si le texte du filtre est contenu dans le nom.
        const domainMatch = !domainFilter || cv.domaine === domainFilter;//convertir le null en true si le filtre est vide || cv.domaine === domainFilter vérifie si le domaine du cv correspond au filtre
        const statusMatch = !statusFilter || cv.status === statusFilter;//
        const keywordMatch = !keywordFilter || cv.keywords.some(k => k.toLowerCase().includes(keywordFilter));//some() →renvoie true si au moins un mot-clé correspond au filtre.
        return nameMatch && domainMatch && statusMatch && keywordMatch; //On ne garde que les CVs qui passent tous les filtres à la fois.
    });

    renderCVs(filteredCVs);
}

// Afficher les CVs
function renderCVs(cvs) {
    const grid = document.getElementById('cvGrid'); //recuperer l'élément HTML avec l'id 'cvGrid' ou seront affichés les CVs
    //si aucun CV trouvé, 
    if (cvs.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <div class="empty-icon">📭</div>
                <h2>Aucun CV trouvé</h2>
                <p>Essayez d'ajuster vos filtres ou ajouter un nouveau CV</p>
            </div>
        `;
        return;
    }
    //sinon afficher les CVs dans la grille
    grid.innerHTML = cvs.map(cv => {
        const fileName = cv.cvFile.split('/').pop();
        const fileExt = fileName.split('.').pop().toUpperCase();
        let fileIcon = fileExt === 'PDF' ? '📄' : '📝';
        return `
            <div class="cv-card ${cv.status}">
                <div class="cv-header">
                    <div>
                        <div class="cv-name">${escapeHtml(cv.nom)}</div>
                        <div class="cv-domain">💼 ${escapeHtml(cv.domaine)}</div>
                    </div>
                    <span class="status-badge ${cv.status}">
                        ${cv.status === 'qualifié' ? '✅' : cv.status === 'non-qualifié' ? '❌' : '⏳'}
                        ${cv.status}
                    </span>
                </div>
                <div class="cv-keywords">
                    ${cv.keywords.map(k => `<span class="keyword"> ${escapeHtml(k)}</span>`).join('')}
                </div>
                <div class="cv-file-info">
                    <span>${fileIcon}</span>
                    <span>${fileName}</span>
                </div>
                <div class="status-selector">
                    <label>🔄 Statut</label>
                    <select onchange="updateStatus('${cv.id}', this.value)">
                        <option value="qualifié" ${cv.status === 'qualifié' ? 'selected' : ''}>✅ Qualifié</option>
                        <option value="non-qualifié" ${cv.status === 'non-qualifié' ? 'selected' : ''}>❌ Non qualifié</option>
                        <option value="en-attente" ${cv.status === 'en-attente' ? 'selected' : ''}>⏳ En attente</option>
                    </select>
                </div>
                <div class="cv-actions">
                    <button class="btn btn-view" onclick="viewCV('${escapeHtml(cv.cvFile)}')">Voir</button>
                    <button class="btn btn-delete" onclick="deleteCV('${cv.id}')"> Supprimer</button>
                </div>
            </div>
        `;
    }).join(''); //join('') → concatène tous les éléments du tableau en une seule chaîne de caractères pour eviter les retours à la ligne et les espaces
}

// Ajouter un CV
async function handleAddCV(e) {
    e.preventDefault();
    if (!selectedFile) {
        showToast(' Veuillez sélectionner un fichier', 'error');
        return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
        const newCV = {
            nom: document.getElementById('nom').value,
            domaine: document.getElementById('domaine').value,
            keywords: document.getElementById('keywords').value.split(',').map(k => k.trim()),
            status: document.getElementById('status').value,
            cvFile: `assets/cvs/${selectedFile.name}`,
            createdAt: new Date().toISOString()
        };
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newCV)
            });
            if (!response.ok) throw new Error('Erreur lors de l\'ajout');
            showToast(' CV ajouté avec succès!', 'success');
            closeModal();
            document.getElementById('cvForm').reset();
            document.getElementById('fileInfo').classList.remove('show');
            selectedFile = null;
            await loadCVs();
        } catch (error) {
            showToast(' Erreur lors de l\'ajout du CV', 'error');
            console.error('Erreur:', error);
        }
    };
    reader.readAsDataURL(selectedFile);
}

// Mettre à jour le statut
async function updateStatus(id, newStatus) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if (!response.ok) throw new Error('Erreur lors de la mise à jour');
        showToast('Statut mis à jour!', 'success');
        await loadCVs();
    } catch (error) {
        showToast('Erreur lors de la mise à jour', 'error');
        console.error('Erreur:', error);
    }
}

// Supprimer un CV
async function deleteCV(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce CV?')) return;
    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Erreur lors de la suppression');
        showToast('CV supprimé avec succès!', 'success');
        await loadCVs();
    } catch (error) {
        showToast('Erreur lors de la suppression', 'error');
        console.error('Erreur:', error);
    }
}

// Voir le CV
function viewCV(url) {
    window.open(url, '_blank');
}

// Modal d'ajout d'un cv 
function openModal() {
    document.getElementById('modal').classList.add('active');
    document.getElementById('cvForm').reset();
    document.getElementById('fileInfo').classList.remove('show');
    selectedFile = null;
}

//pour cacher le model
function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

//fermer le model apres l'ajout du cv 
document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
});

// Toast gere les alertes
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const icon = type === 'success' ? '✅' : '❌';
    toast.innerHTML = icon + '<span>' + message + '</span>';
    toast.className = `toast ${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Échapper HTML pour éviter les injections XSS : ffecte le texte à ce div comme du texte brut, même si text contient des balises HTML ou du JS.
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Sauvegarde des filtres si l'utilisateur ferme la page ou recharge la page dans le navigateur
document.getElementById('filterName').addEventListener('input', (e) => {
    localStorage.setItem('lastFilterName', e.target.value);
});

document.getElementById('filterDomain').addEventListener('change', (e) => {
    localStorage.setItem('lastFilterDomain', e.target.value);
});

document.getElementById('filterStatus').addEventListener('change', (e) => {
    localStorage.setItem('lastFilterStatus', e.target.value);
});

document.getElementById('filterKeywords').addEventListener('input', (e) => {
    localStorage.setItem('lastFilterKeywords', e.target.value);
});

// Restaurer les filtres si la page est reloaded 
window.addEventListener('load', () => {
    const savedName = localStorage.getItem('lastFilterName');
    const savedDomain = localStorage.getItem('lastFilterDomain');
    const savedStatus = localStorage.getItem('lastFilterStatus');
    const savedKeywords = localStorage.getItem('lastFilterKeywords');
    if (savedName) document.getElementById('filterName').value = savedName;
    if (savedDomain) document.getElementById('filterDomain').value = savedDomain;
    if (savedStatus) document.getElementById('filterStatus').value = savedStatus;
    if (savedKeywords) document.getElementById('filterKeywords').value = savedKeywords;
    applyFilters();
});

// Raccourcis clavier
document.addEventListener('keydown', (e) => {
    // permet de filtrer les CVs par nom avec la touche Ctrl + K || firs en bloque la recherche google puis en fait focus sur l'input du recherche par nom
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('filterName').focus();
    }
    // permet de fermer le modal d'ajout d'un CV avec la touche Escape
    if (e.key === 'Escape') {
        closeModal();
    }
});


