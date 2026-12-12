/**
 * app.js
 * Jambatan komunikasi langsung Vercel -> Google Apps Script API (Google Sheets)
 * supaya semua panggilan fungsi sedia ada berjalan lancar 100% tanpa mengubah struktur logik.
 */
(function setupGasBridgeForVercel() {
  if (typeof window.google !== 'undefined' && window.google.script && window.google.script.run) {
    return; // Sudah berjalan dalam Google Apps Script secara langsung
  }

  function createRunner(successHandler, failureHandler) {
    return new Proxy({}, {
      get: function(target, prop) {
        if (prop === 'withSuccessHandler') {
          return function(fn) { return createRunner(fn, failureHandler); };
        }
        if (prop === 'withFailureHandler') {
          return function(fn) { return createRunner(successHandler, fn); };
        }
        return function() {
          const args = Array.prototype.slice.call(arguments);
          const apiUrl = window.GAS_API_URL;
          if (!apiUrl || apiUrl.includes('TAMPAL_ID_DEPLOYMENT')) {
            const cfgErr = new Error('Sila tetapkan window.GAS_API_URL dalam index.html dengan URL Web App Google Apps Script anda.');
            if (typeof failureHandler === 'function') failureHandler(cfgErr);
            else alert(cfgErr.message);
            return;
          }

          fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify({
              fn: String(prop),
              args: args
            })
          })
          .then(function(response) {
            if (!response.ok) {
              throw new Error('Ralat rangkaian pelayan (' + response.status + ')');
            }
            return response.json();
          })
          .then(function(payload) {
            if (payload && payload.ok) {
              if (typeof successHandler === 'function') {
                successHandler(payload.data);
              }
            } else {
              const errObj = new Error((payload && payload.error) ? payload.error : 'Ralat pelayan Google Sheets.');
              if (typeof failureHandler === 'function') {
                failureHandler(errObj);
              } else {
                alert(errObj.message);
              }
            }
          })
          .catch(function(networkErr) {
            if (typeof failureHandler === 'function') {
              failureHandler(networkErr);
            } else {
              alert('Gagal berhubung dengan pangkalan data Google Sheets: ' + networkErr.message);
            }
          });
        };
      }
    });
  }

  window.google = {
    script: {
      run: createRunner(null, null)
    }
  };
})();

/* ============================================================================
   TAMBAH / SALIN KESELURUHAN KOD JAVASCRIPT DARI FAIL Client.html DI BAWAH INI
   (Nota: Dalam fungsi initPwaServiceWorker(), gunakan navigator.serviceWorker.register('/sw.js'))
   ============================================================================ */
