document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('fraud-report-form');
    const submitBtn = document.getElementById('submit-btn');
    const btnText = document.querySelector('.btn-text');
    const spinner = document.querySelector('.spinner');
    const formView = document.getElementById('form-view');
    const successView = document.getElementById('success-view');
    const generatedIdEl = document.getElementById('generated-id');
    const copyBtn = document.getElementById('copy-btn');
    const copyTooltip = document.getElementById('copy-tooltip');
    const resetBtn = document.getElementById('reset-btn');
    const downloadBtn = document.getElementById('download-btn');

    // Store form data for PDF
    let reportData = {};

    // Date pre-fill
    const dateInput = document.getElementById('incidentDate');
    const today = new Date().toISOString().split('T')[0];
    dateInput.max = today;

    // Generate unique Fraud-Event ID
    const generateFraudID = () => {
        const year = new Date().getFullYear();
        const s1 = Math.random().toString(36).substring(2, 6).toUpperCase();
        const s2 = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `FRD-${year}-${s1}-${s2}`;
    };

    // Report height to parent WITHOUT causing scroll
    const reportHeightOnce = () => {
        if (window.parent !== window) {
            setTimeout(() => {
                const h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
                window.parent.postMessage({ type: 'protoHeight', height: h }, '*');
            }, 50);
        }
    };

    // Report height after transitions settle
    const reportHeightAfterTransition = () => {
        setTimeout(reportHeightOnce, 500);
    };

    reportHeightOnce();

    // ── FORM SUBMIT ──────────────────────────────────
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        // Capture form data for PDF
        reportData = {
            name: document.getElementById('fullName').value,
            contact: document.getElementById('contactInfo').value,
            date: document.getElementById('incidentDate').value,
            category: document.getElementById('fraudCategory').options[document.getElementById('fraudCategory').selectedIndex].text,
            description: document.getElementById('description').value || 'Not provided'
        };

        submitBtn.disabled = true;
        btnText.style.opacity = '0';
        spinner.classList.remove('hidden');

        setTimeout(() => {
            submitBtn.disabled = false;
            btnText.style.opacity = '1';
            spinner.classList.add('hidden');

            const newId = generateFraudID();
            generatedIdEl.textContent = newId;
            reportData.id = newId;
            reportData.timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

            formView.classList.remove('active');
            setTimeout(() => {
                successView.classList.add('active');
                reportHeightAfterTransition();
            }, 300);
        }, 1500);
    });

    // ── COPY TO CLIPBOARD ────────────────────────────
    copyBtn.addEventListener('click', async () => {
        const idToCopy = generatedIdEl.textContent;
        try {
            await navigator.clipboard.writeText(idToCopy);
            copyTooltip.classList.add('show');
            setTimeout(() => copyTooltip.classList.remove('show'), 2000);
        } catch (err) {
            prompt("Copy your ID manually:", idToCopy);
        }
    });

    // ── RESET ────────────────────────────────────────
    resetBtn.addEventListener('click', () => {
        successView.classList.remove('active');
        setTimeout(() => {
            form.reset();
            reportData = {};
            formView.classList.add('active');
            reportHeightAfterTransition();
        }, 300);
    });

    // ── PDF GENERATION ───────────────────────────────
    downloadBtn.addEventListener('click', () => {
        const id = reportData.id || generatedIdEl.textContent;

        // Load jsPDF dynamically
        if (typeof window.jspdf === 'undefined') {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.onload = () => generatePDF(id);
            script.onerror = () => fallbackDownload(id);
            document.head.appendChild(script);
        } else {
            generatePDF(id);
        }
    });

    function generatePDF(id) {
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ unit: 'mm', format: 'a4' });
            const W = 210, M = 20;

            // ─── Header bar ───────────────────────
            doc.setFillColor(29, 78, 216);
            doc.rect(0, 0, W, 28, 'F');

            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.text('TrustGuard', M, 12);
            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');
            doc.text('Official Fraud-Event Report Document', M, 20);

            // Right: Secure badge
            doc.setFillColor(5, 150, 105);
            doc.roundedRect(W - M - 36, 8, 36, 12, 2, 2, 'F');
            doc.setFontSize(7);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(255, 255, 255);
            doc.text('256-BIT ENCRYPTED', W - M - 34, 15.5);

            // ─── ID Card ───────────────────────────
            doc.setFillColor(239, 246, 255);
            doc.rect(M, 34, W - M * 2, 22, 'F');
            doc.setDrawColor(29, 78, 216);
            doc.setLineWidth(0.5);
            doc.rect(M, 34, W - M * 2, 22);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(100, 120, 160);
            doc.text('OFFICIAL FRAUD-EVENT ID', W / 2, 41, { align: 'center' });

            doc.setFont('courier', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(29, 78, 216);
            doc.text(id, W / 2, 51, { align: 'center' });

            // ─── Divider ───────────────────────────
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.3);
            doc.line(M, 62, W - M, 62);

            // ─── Incident Details ──────────────────
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text('Incident Details', M, 70);

            const fields = [
                ['Full Legal Name', reportData.name || '—'],
                ['Contact Override', reportData.contact || '—'],
                ['Date of Incident', reportData.date || '—'],
                ['Category of Fraud', reportData.category || '—'],
                ['Report Generated', reportData.timestamp || new Date().toLocaleString()],
            ];

            let y = 78;
            fields.forEach(([label, value]) => {
                // Label
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(71, 85, 105);
                doc.text(label.toUpperCase(), M, y);
                // Value
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                doc.setTextColor(15, 23, 42);
                doc.text(value, M, y + 5.5);
                y += 16;
            });

            // ─── Description ─────────────────────
            doc.setDrawColor(226, 232, 240);
            doc.line(M, y, W - M, y);
            y += 8;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text('Brief Description', M, y);
            y += 7;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(71, 85, 105);
            const descLines = doc.splitTextToSize(reportData.description || 'Not provided', W - M * 2);
            doc.text(descLines, M, y);
            y += descLines.length * 5.5 + 10;

            // ─── Next Steps ────────────────────────
            doc.setFillColor(249, 250, 251);
            doc.rect(M, y, W - M * 2, 38, 'F');
            doc.setDrawColor(226, 232, 240);
            doc.rect(M, y, W - M * 2, 38);
            y += 7;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(15, 23, 42);
            doc.text('Next Steps', M + 4, y);
            y += 7;

            const steps = [
                '1  Share this ID with your bank fraud unit immediately',
                '2  Provide it to law enforcement / cybercrime cell',
                '3  Keep this document as your official incident record',
            ];
            steps.forEach(step => {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.setTextColor(71, 85, 105);
                doc.text(step, M + 4, y);
                y += 7;
            });

            // ─── Footer ───────────────────────────
            const footerY = 280;
            doc.setFillColor(248, 250, 252);
            doc.rect(0, footerY, W, 17, 'F');
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(148, 163, 184);
            doc.text('This document was generated by TrustGuard — a Design Thinking prototype for digital fraud reporting.', W / 2, footerY + 6, { align: 'center' });
            doc.text('EHIX Design Thinking Project · May 2026 · ID: ' + id, W / 2, footerY + 11, { align: 'center' });

            doc.save(`TrustGuard_Report_${id}.pdf`);
        } catch (err) {
            console.error('PDF error:', err);
            fallbackDownload(id);
        }
    }

    function fallbackDownload(id) {
        // Create a simple text blob as fallback
        const content = `TRUSTGUARD — FRAUD EVENT REPORT\n${'='.repeat(40)}\n\nFraud-Event ID: ${id}\nName: ${reportData.name || '—'}\nContact: ${reportData.contact || '—'}\nDate: ${reportData.date || '—'}\nCategory: ${reportData.category || '—'}\nDescription: ${reportData.description || 'Not provided'}\nGenerated: ${new Date().toLocaleString()}\n\nNEXT STEPS:\n1. Share this ID with your bank fraud unit\n2. Provide it to law enforcement\n3. Keep this as your official reference\n`;
        const blob = new Blob([content], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `TrustGuard_Report_${id}.txt`;
        a.click();
    }
});
