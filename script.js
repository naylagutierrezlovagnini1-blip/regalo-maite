/* Para Maite — navegación, sobres, lluvia final y sonido */
(() => {
  'use strict';

  const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Sonido ----------
     Todo se genera con Web Audio: no hay archivos de audio.
     Arranca desactivado y solo se activa con el botón. */
  const Sonido = (() => {
    let ctx = null;
    let activo = false;

    function contexto() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function nota(frecuencia, inicio, duracion, volumen) {
      const t = ctx.currentTime + inicio;
      const osc = ctx.createOscillator();
      const ganancia = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frecuencia, t);
      ganancia.gain.setValueAtTime(0.0001, t);
      ganancia.gain.exponentialRampToValueAtTime(volumen, t + 0.05);
      ganancia.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
      osc.connect(ganancia).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duracion + 0.05);
    }

    // Ruido corto y filtrado que imita el papel
    function papel() {
      const largo = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
      const datos = buffer.getChannelData(0);
      for (let i = 0; i < largo; i++) {
        datos[i] = (Math.random() * 2 - 1) * (1 - i / largo);
      }
      const fuente = ctx.createBufferSource();
      const filtro = ctx.createBiquadFilter();
      const ganancia = ctx.createGain();
      fuente.buffer = buffer;
      filtro.type = 'bandpass';
      filtro.frequency.value = 1800;
      filtro.Q.value = 0.9;
      ganancia.gain.value = 0.14;
      fuente.connect(filtro).connect(ganancia).connect(ctx.destination);
      fuente.start();
    }

    return {
      alternar() {
        activo = !activo;
        if (activo && contexto()) nota(660, 0, 0.5, 0.05);
        return activo;
      },
      carpeta() {
        if (activo && contexto()) nota(523.25, 0, 0.7, 0.035);
      },
      sobre() {
        if (activo && contexto()) papel();
      },
      final() {
        if (!activo || !contexto()) return;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nota(f, i * 0.16, 1.6, 0.05));
      }
    };
  })();

  /* ---------- Navegación entre pantallas ---------- */
  const pantallas = document.querySelectorAll('.pantalla');
  const btnVolver = document.getElementById('btnVolver');

  function irA(id) {
    const destino = document.getElementById(id);
    if (!destino) return;

    pantallas.forEach((p) => p.classList.toggle('is-active', p === destino));
    destino.scrollTop = 0;
    btnVolver.classList.toggle('is-visible', id !== 'portada' && id !== 'menu');

    const titulo = destino.querySelector('h1, h2');
    if (titulo) {
      titulo.setAttribute('tabindex', '-1');
      titulo.focus({ preventScroll: true });
    }
  }

  document.getElementById('btnPostal').addEventListener('click', () => irA('menu'));
  btnVolver.addEventListener('click', () => irA('menu'));

  document.querySelectorAll('.carpeta').forEach((carpeta) => {
    carpeta.addEventListener('click', () => {
      Sonido.carpeta();
      carpeta.classList.add('is-pulsada');
      const retraso = movimientoReducido.matches ? 0 : 380;
      setTimeout(() => {
        carpeta.classList.remove('is-pulsada');
        irA(carpeta.dataset.destino);
      }, retraso);
    });
  });

  /* ---------- Botón de sonido ---------- */
  const btnSonido = document.getElementById('btnSonido');
  const textoSonido = document.getElementById('textoSonido');

  btnSonido.addEventListener('click', () => {
    const encendido = Sonido.alternar();
    btnSonido.setAttribute('aria-pressed', String(encendido));
    textoSonido.textContent = encendido ? 'Sonido activado' : 'Sonido apagado';
  });

  /* ---------- Sobres sorpresa ---------- */
  const sobres = Array.from(document.querySelectorAll('.sobre'));
  const contador = document.getElementById('contador');
  const final = document.getElementById('final');
  const capaLluvia = document.getElementById('lluvia');
  let abiertos = 0;

  sobres.forEach((sobre) => {
    const boton = sobre.querySelector('.sobre__boton');
    const pista = sobre.querySelector('.sobre__pista');

    boton.addEventListener('click', () => {
      if (sobre.classList.contains('is-open')) return;

      sobre.classList.add('is-open');
      boton.setAttribute('aria-expanded', 'true');
      pista.textContent = 'Abierto ♡';
      Sonido.sobre();

      abiertos += 1;
      contador.textContent = String(abiertos);

      if (abiertos === sobres.length) revelarFinal();
    });
  });

  function revelarFinal() {
    setTimeout(() => {
      final.classList.add('is-visible');
      final.scrollIntoView({
        behavior: movimientoReducido.matches ? 'auto' : 'smooth',
        block: 'center'
      });
      Sonido.final();
      lanzarLluvia();
    }, movimientoReducido.matches ? 400 : 1000);
  }

  /* ---------- Lluvia de corazones y flores ---------- */
  const CORAZON = '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  const FLOR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="6" r="4.2"/><circle cx="17.7" cy="10.2" r="4.2"/><circle cx="15.5" cy="17" r="4.2"/><circle cx="8.5" cy="17" r="4.2"/><circle cx="6.3" cy="10.2" r="4.2"/><circle class="centro" cx="12" cy="11.8" r="2.4"/></svg>';
  const COLORES = ['#680D0A', '#8E2A24', '#BC9A8A', '#9A5B4B', '#D7A99A'];

  function lanzarLluvia() {
    if (movimientoReducido.matches) return;

    for (let i = 0; i < 48; i++) {
      const pieza = document.createElement('span');
      pieza.className = 'pieza';
      pieza.innerHTML = Math.random() < 0.55 ? CORAZON : FLOR;
      pieza.style.setProperty('--x', `${(Math.random() * 100).toFixed(1)}vw`);
      pieza.style.setProperty('--tam', `${(14 + Math.random() * 14).toFixed(0)}px`);
      pieza.style.setProperty('--dur', `${(3.8 + Math.random() * 3.2).toFixed(2)}s`);
      pieza.style.setProperty('--retraso', `${(Math.random() * 1.6).toFixed(2)}s`);
      pieza.style.setProperty('--deriva', `${(Math.random() * 120 - 60).toFixed(0)}px`);
      pieza.style.setProperty('--giro', `${(Math.random() * 540 - 270).toFixed(0)}deg`);
      pieza.style.setProperty('--color', COLORES[Math.floor(Math.random() * COLORES.length)]);
      pieza.addEventListener('animationend', () => pieza.remove());
      capaLluvia.appendChild(pieza);
    }
  }
})();
