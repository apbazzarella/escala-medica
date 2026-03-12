import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export async function fetchDoctors() {
  const res = await fetch('/api/doctors');
  if (!res.ok) throw new Error('Failed to fetch doctors');
  try {
    return await res.json();
  } catch (e) {
    const text = await res.text();
    console.error('Failed to parse doctors JSON. Response:', text);
    throw e;
  }
}

export async function fetchShifts() {
  const res = await fetch('/api/shifts');
  if (!res.ok) throw new Error('Failed to fetch shifts');
  try {
    return await res.json();
  } catch (e) {
    const text = await res.text();
    console.error('Failed to parse shifts JSON. Response:', text);
    throw e;
  }
}

export async function fetchStats(month?: string) {
  const url = month ? `/api/stats?month=${month}` : '/api/stats';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch stats');
  try {
    return await res.json();
  } catch (e) {
    const text = await res.text();
    console.error('Failed to parse stats JSON. Response:', text);
    throw e;
  }
}

export async function createDoctor(doctor: any) {
  const res = await fetch('/api/doctors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(doctor)
  });
  if (!res.ok) {
    let errorMsg = 'Falha ao criar médico';
    try {
      const error = await res.json();
      errorMsg = error.error || errorMsg;
    } catch (e) {
      const text = await res.text();
      console.error('Failed to parse createDoctor error JSON. Response:', text);
    }
    throw new Error(errorMsg);
  }
  try {
    return await res.json();
  } catch (e) {
    const text = await res.text();
    console.error('Failed to parse createDoctor success JSON. Response:', text);
    throw e;
  }
}

export async function updateDoctor(id: string, doctor: any) {
  const res = await fetch(`/api/doctors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(doctor)
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Falha ao atualizar médico');
  }
  return res.json();
}

export async function deleteDoctor(id: string) {
  const res = await fetch(`/api/doctors/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Falha ao excluir médico');
  }
  return res.json();
}

export async function createShift(shift: any) {
  const res = await fetch('/api/shifts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(shift)
  });
  if (!res.ok) {
    let errorMsg = 'Falha ao criar plantão';
    try {
      const error = await res.json();
      errorMsg = error.error || errorMsg;
    } catch (e) {
      const text = await res.text();
      console.error('Failed to parse createShift error JSON. Response:', text);
    }
    throw new Error(errorMsg);
  }
  try {
    return await res.json();
  } catch (e) {
    const text = await res.text();
    console.error('Failed to parse createShift success JSON. Response:', text);
    throw e;
  }
}

export async function updateShift(id: string, shift: any) {
  const res = await fetch(`/api/shifts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(shift)
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Falha ao atualizar plantão');
  }
  return res.json();
}

export async function deleteShift(id: string) {
  const res = await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Falha ao excluir plantão');
  }
  return res.json();
}

export async function fetchActiveDoctor() {
  const res = await fetch('/api/active-doctor');
  if (!res.ok) throw new Error('Failed to fetch active doctor');
  return res.json();
}

export async function setActiveDoctor(doctorId: string) {
  const res = await fetch('/api/active-doctor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ doctorId })
  });
  return res.json();
}

export async function login(credentials: any) {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Falha no login');
  }
  return res.json();
}

export async function logout() {
  const res = await fetch('/api/logout', { method: 'POST' });
  return res.json();
}

export async function fetchMe() {
  const res = await fetch('/api/me');
  if (!res.ok) return null;
  return res.json();
}
