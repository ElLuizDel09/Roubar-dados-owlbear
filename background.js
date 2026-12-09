/*
 * Página de fundo do Rolador.
 * Fica ouvindo as rolagens dos outros jogadores mesmo com o painel fechado:
 * guarda no histórico local e mostra um aviso curto na tela (se ativado).
 */
(function () {
  'use strict';
  const Core = window.RoladorCore;
  const OBR = window.OBR;
  if (!OBR || !OBR.isAvailable) return;

  let panelOpen = false;

  OBR.onReady(() => {
    OBR.action.onOpenChange((isOpen) => { panelOpen = isOpen; });
    OBR.action.isOpen().then((isOpen) => { panelOpen = isOpen; }).catch(() => {});

    OBR.broadcast.onMessage(Core.CHANNEL, (event) => {
      const roll = Core.sanitizeRoll(event.data);
      if (!roll) return;
      const isNew = Core.addToFeed(roll);
      if (isNew && !panelOpen && Core.store.get('notify', true)) {
        OBR.notification.show(`${roll.name}: ${roll.label} = ${roll.total}`, 'DEFAULT');
      }
    });
  });
})();
