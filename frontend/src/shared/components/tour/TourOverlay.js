import React from 'react';
import { HelpBottomSheet } from '../HelpBottomSheet';
import { useTour } from './TourContext';

export function TourOverlay() {
  const { guiaActiva, cerrarGuia } = useTour();

  return (
    <HelpBottomSheet
      visible={Boolean(guiaActiva)}
      titulo={guiaActiva?.titulo || 'Guía rápida'}
      subtitulo={guiaActiva?.subtitulo || ''}
      items={guiaActiva?.items || []}
      onCerrar={cerrarGuia}
    />
  );
}
