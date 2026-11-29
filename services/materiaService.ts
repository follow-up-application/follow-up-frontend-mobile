import { apiRequest, apiRequestVoid } from '@/services/httpClient';
import type { CreateMateriaRequest, Materia, UpdateMateriaRequest } from '@/types/materia';

let materiasPromise: Promise<Materia[]> | null = null;

export function invalidarMaterias(): void {
    materiasPromise = null;
}

/** GET /materias — solo administrador. Cacheado durante la sesión. */
export function getMaterias(force = false): Promise<Materia[]> {
    if (!materiasPromise || force) {
        materiasPromise = apiRequest<Materia[]>('/materias').catch((error) => {
            materiasPromise = null;
            throw error;
        });
    }

    return materiasPromise;
}

/** GET /materias/buscar?search= — administrador y alumno (el alumno ve su curso). */
export function buscarMaterias(search: string): Promise<Materia[]> {
    return apiRequest<Materia[]>('/materias/buscar', { query: { search } });
}

/** POST /materias — solo administrador. */
export async function crearMateria(request: CreateMateriaRequest): Promise<Materia> {
    const materia = await apiRequest<Materia>('/materias', { method: 'POST', body: request });
    invalidarMaterias();
    return materia;
}

/** GET /materias/{id} — solo administrador. */
export function getMateria(id: number): Promise<Materia> {
    return apiRequest<Materia>(`/materias/${id}`);
}

/** PUT /materias/{id} — actualiza sólo los campos enviados (200). */
export async function updateMateria(id: number, request: UpdateMateriaRequest): Promise<Materia> {
    const materia = await apiRequest<Materia>(`/materias/${id}`, { method: 'PUT', body: request });
    invalidarMaterias();
    return materia;
}

/** DELETE /materias/{id} — responde 204. */
export async function deleteMateria(id: number): Promise<void> {
    await apiRequestVoid(`/materias/${id}`, { method: 'DELETE' });
    invalidarMaterias();
}