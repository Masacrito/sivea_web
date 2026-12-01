<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { mensajeDeError } from '@/api/http'
import { destinoSeguro } from '@/router/destino'
import MarcaSivea from '@/components/MarcaSivea.vue'
import PatronTextil from '@/components/PatronTextil.vue'
import { PhEye, PhEyeSlash, PhWarningCircle, PhDeviceMobile } from '@phosphor-icons/vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ username: '', password: '' })
const enviando = ref(false)
const error = ref<string | null>(null)
const mostrarPassword = ref(false)
const baseUrl = import.meta.env.BASE_URL

async function entrar() {
  if (enviando.value) return
  error.value = null
  if (!form.username.trim() || !form.password) {
    error.value = 'Escribe tu usuario y tu contraseña.'
    return
  }

  enviando.value = true
  try {
    await auth.entrar(form.username.trim(), form.password)
    await router.replace(destinoSeguro(route.query.desde))
  } catch (e) {
    error.value = mensajeDeError(e, 'No se pudo iniciar sesión. Intenta de nuevo.')
    form.password = ''
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="login-shell">
    <a href="#acceso" class="skip-login">Saltar al formulario</a>

    <main class="login-main">
      <header class="login-brand">
        <MarcaSivea class="login-organism" />
        <img
          :src="`${baseUrl}logo.png`"
          alt="Humanismo que Transforma, Gobierno de Chiapas 2024–2030"
          width="192"
          height="163"
          class="government-logo government-logo-mobile"
        />
      </header>

      <div id="acceso" class="login-content" tabindex="-1">
        <p class="login-eyebrow">Panel de coordinación y administración</p>
        <h1>Bienvenido<br />a SIVEA.</h1>
        <p class="login-intro">Inicia sesión con tu cuenta institucional.</p>

        <p v-if="auth.avisoSalida && !error" role="status" class="login-notice">
          {{ auth.avisoSalida }}
        </p>

        <form class="login-form" novalidate :aria-busy="enviando" @submit.prevent="entrar">
          <div v-if="error" id="error-login" role="alert" class="login-error">
            <PhWarningCircle :size="20" weight="fill" class="shrink-0" aria-hidden="true" />
            <span>{{ error }}</span>
          </div>

          <div class="login-field">
            <label for="username">Usuario</label>
            <input
              id="username"
              v-model="form.username"
              class="campo"
              type="text"
              name="username"
              autocomplete="username"
              autocapitalize="none"
              spellcheck="false"
              placeholder="Tu usuario institucional"
              required
              :readonly="enviando"
              :aria-invalid="!!error"
              :aria-describedby="error ? 'error-login' : undefined"
            />
          </div>

          <div class="login-field">
            <label for="password">Contraseña</label>
            <div class="login-password">
              <input
                id="password"
                v-model="form.password"
                class="campo"
                :type="mostrarPassword ? 'text' : 'password'"
                name="password"
                autocomplete="current-password"
                placeholder="Tu contraseña"
                required
                :readonly="enviando"
                :aria-invalid="!!error"
                :aria-describedby="error ? 'error-login' : undefined"
              />
              <button
                type="button"
                class="password-toggle"
                :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                :aria-pressed="mostrarPassword"
                aria-controls="password"
                @click="mostrarPassword = !mostrarPassword"
              >
                <component
                  :is="mostrarPassword ? PhEyeSlash : PhEye"
                  :size="21"
                  weight="bold"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <button type="submit" class="boton-primario login-submit" :disabled="enviando">
            {{ enviando ? 'Iniciando sesión…' : 'Iniciar sesión' }}
          </button>
          <p class="login-progress sr-only" role="status">
            {{ enviando ? 'Verificando tus datos. Espera un momento.' : '' }}
          </p>
        </form>

        <div class="login-help">
          <p class="login-help-title">¿Necesitas recuperar tu acceso?</p>
          <p>La administración estatal puede restablecer tu contraseña.</p>
        </div>
      </div>

      <footer class="login-footer">
        <PhDeviceMobile :size="20" weight="bold" aria-hidden="true" />
        <p>¿Eres PVS? Registra tus actividades desde la app SIVEA.</p>
      </footer>
    </main>

    <aside class="login-identity" aria-label="Acerca de SIVEA">
      <div class="identity-top">
        <img
          :src="`${baseUrl}logo.png`"
          alt="Humanismo que Transforma, Gobierno de Chiapas 2024–2030"
          width="192"
          height="163"
          class="government-logo"
        />
      </div>

      <div class="identity-content">
        <div class="identity-art" aria-hidden="true">
          <div class="art-pattern"><PatronTextil :opacidad="0.32" /></div>
          <div class="art-frame art-frame-back" />
          <div class="art-frame art-frame-front">
            <span class="art-line art-line-long" />
            <span class="art-line" />
            <div class="art-grid">
              <span class="art-cell art-cell-solid" /><span class="art-cell" />
              <span class="art-cell" /><span class="art-cell art-cell-solid" />
            </div>
            <span class="art-rule" />
            <span class="art-caption">SIVEA · ICHEJA</span>
          </div>
          <span class="art-square" />
        </div>

        <p class="identity-eyebrow">Educación que deja huella</p>
        <h2>El trabajo en campo.<br />El respaldo aquí.</h2>
        <p class="identity-description">
          Un espacio para revisar evidencias y acompañar cada avance educativo en Chiapas.
        </p>
      </div>

      <footer class="identity-footer">
        <span class="identity-motto">ICHEJA<br /><strong>Gobierno de Chiapas</strong></span>
        <span class="identity-system"
          >Sistema Digital de Verificación<br />de Evidencias y Avance Educativo</span
        >
      </footer>
    </aside>
  </div>
</template>

<style scoped>
.login-shell {
  display: grid;
  min-height: 100dvh;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  background: var(--color-superficie);
}
.skip-login {
  position: fixed;
  z-index: var(--z-index-aviso);
  left: 1rem;
  top: 1rem;
  padding: 0.75rem 1rem;
  background: white;
  transform: translateY(-200%);
}
.skip-login:focus {
  transform: translateY(0);
}
.login-main {
  display: flex;
  flex-direction: column;
  padding: 2.5rem clamp(2rem, 5vw, 5.5rem) 1.75rem;
}
.login-brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-shrink: 0;
}
.login-organism {
  --marca-altura: 5rem;
  --marca-separacion: 1.25rem;
}
.government-logo {
  display: block;
  width: 7rem;
  height: auto;
  object-fit: contain;
}
.government-logo-mobile {
  display: none;
}
.login-content {
  width: 100%;
  max-width: 25rem;
  margin: auto;
  padding: 3rem 0;
}
.login-content:focus {
  outline: none;
}
.login-eyebrow,
.identity-eyebrow {
  font-size: 0.75rem;
  font-weight: 650;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--color-jade-800);
}
h1 {
  margin-top: 1.25rem;
  font-size: clamp(2.75rem, 4vw, 3.625rem);
  font-weight: 600;
  line-height: 1.04;
  letter-spacing: -0.055em;
}
.login-intro {
  margin-top: 1.25rem;
  color: var(--color-texto-suave);
  font-size: 1rem;
}
.login-form {
  margin-top: 2rem;
  display: grid;
  gap: 1.25rem;
}
.login-field label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}
.login-field .campo {
  min-height: 3.25rem;
  border-radius: 6px;
  font-size: 1rem;
}
.login-field .campo::placeholder {
  color: var(--color-texto-suave);
  opacity: 1;
}
.login-password {
  position: relative;
}
.login-password .campo {
  padding-right: 3.5rem;
}
.password-toggle {
  position: absolute;
  right: 0.25rem;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 4px;
  color: var(--color-texto-suave);
  cursor: pointer;
  transition:
    background-color 180ms,
    color 180ms;
}
.password-toggle:hover {
  background: var(--color-jade-50);
  color: var(--color-jade-800);
}
.login-submit {
  min-height: 3.25rem;
  border-radius: 6px;
  margin-top: 0.25rem;
  font-size: 0.9375rem;
  cursor: pointer;
}
.login-error,
.login-notice {
  padding: 0.875rem 1rem;
  font-size: 0.875rem;
  line-height: 1.5;
  border-radius: 6px;
}
.login-error {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  color: var(--color-cinabrio);
  background: var(--color-cinabrio-50);
  border: 1px solid var(--color-cinabrio);
}
.login-notice {
  margin-top: 1.5rem;
  border: 1px solid var(--color-arena);
  background: var(--color-fondo);
}
.login-help {
  margin-top: 1.75rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-borde);
  font-size: 0.875rem;
  color: var(--color-texto-suave);
  line-height: 1.6;
}
.login-help-title {
  color: var(--color-texto);
  font-weight: 600;
  margin-bottom: 0.25rem;
}
.login-footer {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  color: var(--color-texto-suave);
  font-size: 0.8125rem;
}
.login-footer svg {
  flex-shrink: 0;
}
.login-identity {
  display: flex;
  flex-direction: column;
  margin: 0.875rem 0.875rem 0.875rem 0;
  padding: 2.25rem clamp(2rem, 4vw, 4rem) 1.75rem;
  background: #edf3ef;
  border-radius: 8px;
  color: #23483e;
  overflow: hidden;
}
.identity-top {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
}
.identity-content {
  margin: auto 0;
  padding: 2rem 0 2.5rem;
}
.identity-art {
  position: relative;
  width: 20rem;
  max-width: 100%;
  height: 16rem;
  margin: 0 auto 2.5rem;
}
.art-pattern {
  position: absolute;
  width: 11rem;
  height: 12rem;
  top: 1rem;
  right: -1rem;
  overflow: hidden;
}
.art-frame {
  position: absolute;
  width: 10.5rem;
  height: 13rem;
  border: 1px solid #779a8c;
  border-radius: 4px;
}
.art-frame-back {
  top: 0.75rem;
  left: 3.5rem;
  transform: rotate(-13deg);
  background: #dae8df;
}
.art-frame-front {
  top: 1.75rem;
  left: 5.5rem;
  transform: rotate(7deg);
  padding: 1.5rem;
  background: #f7faf7;
  box-shadow: 0 12px 24px rgb(35 72 62 / 0.04);
}
.art-line {
  display: block;
  width: 3rem;
  height: 3px;
  margin-bottom: 0.5rem;
  background: #a0b8aa;
}
.art-line-long {
  width: 4.75rem;
  background: #3b7863;
}
.art-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
  margin-top: 1.25rem;
}
.art-cell {
  height: 2.125rem;
  border: 1px solid #8cab9b;
  background: #e6eee8;
}
.art-cell-solid {
  background: #4a806b;
  border-color: #4a806b;
}
.art-rule {
  display: block;
  height: 1px;
  background: #c1d1c5;
  margin-top: 1.25rem;
}
.art-caption {
  display: block;
  font-size: 0.5625rem;
  letter-spacing: 0.1em;
  margin-top: 0.5rem;
  font-weight: 600;
}
.art-square {
  position: absolute;
  width: 2rem;
  height: 2rem;
  border: 1px solid #9cb6a7;
  bottom: 1.25rem;
  left: 2rem;
  transform: rotate(45deg);
}
.identity-eyebrow {
  color: #38634f;
}
h2 {
  font-size: clamp(1.875rem, 3vw, 2.875rem);
  font-weight: 550;
  line-height: 1.12;
  letter-spacing: -0.045em;
  margin-top: 1rem;
}
.identity-description {
  max-width: 36ch;
  font-size: 0.9375rem;
  line-height: 1.7;
  margin-top: 1.25rem;
  color: #4a665a;
}
.identity-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #c5d5c9;
}
.identity-motto {
  font-size: 1rem;
  line-height: 1.15;
  letter-spacing: -0.025em;
}
.identity-motto strong {
  font-weight: 700;
}
.identity-system {
  font-size: 0.6875rem;
  line-height: 1.5;
  text-align: right;
}
@media (min-width: 1600px) {
  .login-content {
    max-width: 27rem;
  }
}
@media (max-width: 1100px) {
  .login-main {
    padding-left: 2rem;
    padding-right: 2rem;
  }
  .login-identity {
    padding-left: 2rem;
    padding-right: 2rem;
  }
  .identity-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  .identity-system {
    text-align: left;
  }
}
@media (max-width: 767px) {
  .login-organism {
    --marca-altura: 4.5rem;
    --marca-separacion: 0.75rem;
  }
  .government-logo-mobile {
    display: block;
    width: 5.25rem;
    flex-shrink: 0;
  }
  .login-shell {
    grid-template-columns: minmax(0, 1fr);
  }
  .login-main {
    min-height: 100dvh;
    padding: 1.75rem 1.5rem 1.5rem;
  }
  .login-content {
    padding: 1.5rem 0;
    max-width: 25rem;
  }
  h1 {
    font-size: 3rem;
  }
  .login-eyebrow {
    font-size: 0.6875rem;
    letter-spacing: 0.065em;
  }
  .login-identity {
    display: none;
  }
  .login-footer {
    max-width: 25rem;
    width: 100%;
    margin: 0 auto;
    align-items: flex-start;
  }
}
@media (max-width: 380px) {
  .login-brand {
    gap: 1rem;
  }
  .government-logo-mobile {
    width: 4.75rem;
  }
}
@media (max-height: 850px) and (min-width: 768px) {
  .login-main {
    padding-top: 1.75rem;
  }
  .login-content {
    padding: 1rem 0;
  }
  h1 {
    font-size: 2.875rem;
  }
  .identity-content {
    padding: 1.5rem 0 2rem;
  }
  .identity-art {
    height: 13rem;
    transform: scale(0.8);
    transform-origin: center;
    margin-bottom: 2rem;
  }
}
</style>
