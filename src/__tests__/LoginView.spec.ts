import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { useAuthStore } from '@/stores/auth'

function montarLogin() {
  const pinia = createPinia()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: LoginView }],
  })
  const wrapper = mount(LoginView, { global: { plugins: [pinia, router] } })
  return { wrapper, auth: useAuthStore(pinia), router }
}

describe('LoginView', () => {
  it('pide usuario y contraseña antes de enviar', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: LoginView }],
    })
    const wrapper = mount(LoginView, { global: { plugins: [createPinia(), router] } })

    expect(wrapper.find('label[for="username"]').text()).toBe('Usuario')
    expect(wrapper.find('#password').attributes('autocomplete')).toBe('current-password')

    await wrapper.find('form').trigger('submit')
    expect(wrapper.find('[role="alert"]').text()).toBe('Escribe tu usuario y tu contraseña.')
    expect(wrapper.find('#username').attributes('aria-invalid')).toBe('true')
  })

  it('permite mostrar y ocultar la contraseña sin perder su valor', async () => {
    const { wrapper } = montarLogin()
    await wrapper.get('#password').setValue('clave-de-prueba')
    const toggle = wrapper.get('button[aria-controls="password"]')

    await toggle.trigger('click')
    expect(wrapper.get('#password').attributes('type')).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('Ocultar contraseña')
    expect(toggle.attributes('aria-pressed')).toBe('true')

    await toggle.trigger('click')
    expect(wrapper.get('#password').attributes('type')).toBe('password')
    expect((wrapper.get('#password').element as HTMLInputElement).value).toBe('clave-de-prueba')
  })

  it('evita envíos duplicados y conserva la navegación al completar el acceso', async () => {
    const { wrapper, auth, router } = montarLogin()
    let completar!: () => void
    const login = vi.spyOn(auth, 'entrar').mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          completar = resolve
        }),
    )
    const navegar = vi.spyOn(router, 'replace').mockResolvedValue(undefined)
    await wrapper.get('#username').setValue('  coordinacion  ')
    await wrapper.get('#password').setValue('clave-de-prueba')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')

    expect(login).toHaveBeenCalledExactlyOnceWith('coordinacion', 'clave-de-prueba')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('form').attributes('aria-busy')).toBe('true')

    completar()
    await flushPromises()
    expect(navegar).toHaveBeenCalledWith('/')
    expect(wrapper.get('form').attributes('aria-busy')).toBe('false')
  })

  it('limpia la contraseña y permite reintentar cuando el acceso falla', async () => {
    const { wrapper, auth } = montarLogin()
    vi.spyOn(auth, 'entrar').mockRejectedValue(new Error('fallo de prueba'))
    await wrapper.get('#username').setValue('coordinacion')
    await wrapper.get('#password').setValue('clave-de-prueba')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('No se pudo iniciar sesión')
    expect((wrapper.get('#password').element as HTMLInputElement).value).toBe('')
    expect((wrapper.get('#username').element as HTMLInputElement).value).toBe('coordinacion')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
  })
})
