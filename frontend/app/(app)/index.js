import React from 'react';
import { useAuth } from '../../src/features/auth/context/AuthContext';
import { BackofficeDashboardScreen } from '../../src/features/backoffice/screens/BackofficeDashboardScreen';
import { DashboardScreen } from '../../src/features/dashboard/screens/DashboardScreen';

export default function InicioRoute() {
  const { usuario } = useAuth();
  const esSuperadminGlobal = usuario?.rol === 'superadmin' && !usuario?.id_academia;

  if (esSuperadminGlobal) {
    return <BackofficeDashboardScreen />;
  }

  return <DashboardScreen />;
}
