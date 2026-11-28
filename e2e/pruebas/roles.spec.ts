import { expect, test } from '@playwright/test';

import { ADMIN, TRABAJADOR, iniciarSesion } from './utilidades';

test.describe('Login y permisos por rol (RF-01, RF-02, sección 2)', () => {
  test('el administrador entra al dashboard y ve todo el menú', async ({ page }) => {
    await iniciarSesion(page, ADMIN);
    await expect(page).toHaveURL(/dashboard/);
    const menu = page.locator('aside nav');
    for (const opcion of ['Dashboard', 'Movimientos', 'Espacios', 'Vehículos', 'Mensualidades', 'Reportes', 'Configuración']) {
      await expect(menu.getByRole('link', { name: opcion })).toBeVisible();
    }
    await expect(page.getByText('Ingresos de hoy')).toBeVisible();
  });

  test('el trabajador entra a movimientos y no ve lo del administrador', async ({ page }) => {
    await iniciarSesion(page, TRABAJADOR);
    await expect(page).toHaveURL(/movimientos/);
    const menu = page.locator('aside nav');
    await expect(menu.getByRole('link', { name: 'Reportes' })).toHaveCount(0);
    await expect(menu.getByRole('link', { name: 'Configuración' })).toHaveCount(0);

    // Aunque escriba la ruta, el guard lo devuelve a su inicio
    for (const ruta of ['/reportes/ingresos', '/configuracion/usuarios']) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/movimientos/);
    }

    // En el dashboard ve solo su turno
    await page.goto('/dashboard');
    await expect(page.getByText('Ingresos de tu turno')).toBeVisible();
  });

  test('credenciales incorrectas y cierre de sesión', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Correo electrónico').fill(ADMIN.email);
    const clave = page.getByLabel('Contraseña', { exact: true });
    await clave.fill('equivocada');
    await expect(clave).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Mostrar contraseña' }).click();
    await expect(clave).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ocultar contraseña' }).click();
    await expect(clave).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.getByText('Correo o contraseña incorrectos.')).toBeVisible();

    await iniciarSesion(page, ADMIN);
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/login/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/login/);
  });

  test('cada usuario cambia su propia contraseña', async ({ page }) => {
    // Usuario temporal para no cambiar la clave de los que usan las demás pruebas
    await iniciarSesion(page, ADMIN);
    const token = await page.evaluate(() => localStorage.getItem('pc_access'));
    const usuario = { email: `prueba${Date.now()}@parkcontrol.com`, clave: 'Temporal#2026' };
    const creado = await page.request.post('/api/usuarios/', {
      headers: { Authorization: `Bearer ${token}` },
      data: { email: usuario.email, first_name: 'Prueba', last_name: 'Clave', rol: 'TRABAJADOR', password: usuario.clave },
    });
    expect(creado.ok()).toBeTruthy();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();

    await iniciarSesion(page, usuario);
    await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
    const modal = page.getByRole('dialog');
    await modal.getByLabel('Contraseña actual').fill('equivocada');
    await modal.getByLabel('Nueva contraseña', { exact: true }).fill('NuevaClave#2026');
    await modal.getByLabel('Repite la nueva contraseña').fill('NuevaClave#2026');
    await modal.getByRole('button', { name: 'Cambiar contraseña' }).click();
    await expect(modal).toContainText('La contraseña actual no es correcta.');

    await modal.getByLabel('Contraseña actual').fill(usuario.clave);
    await modal.getByRole('button', { name: 'Cambiar contraseña' }).click();
    await expect(page.locator('.notificacion', { hasText: 'Contraseña actualizada' })).toBeVisible();
    await expect(modal).toBeHidden();

    // La anterior ya no sirve y la nueva sí
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page).toHaveURL(/login/);
    await expect(page.getByLabel('Correo electrónico')).toBeEditable();
    await page.getByLabel('Correo electrónico').fill(usuario.email);
    await page.getByLabel('Contraseña', { exact: true }).fill(usuario.clave);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await expect(page.locator('.alerta')).toBeVisible();
    await iniciarSesion(page, { email: usuario.email, clave: 'NuevaClave#2026' });
    await expect(page).toHaveURL(/movimientos/); // un trabajador entra a Movimientos
  });
});
