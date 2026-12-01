/* Adaptador del diálogo de tiradas para el tablero abierto en su propia pestaña. */
(function () {
  'use strict';
  const dice = (sides = 20) => {
    let n;
    const limit = Math.floor(4294967296 / sides) * sides;
    do n = crypto.getRandomValues(new Uint32Array(1))[0];
    while (n >= limit);
    return (n % sides) + 1;
  };
  window.BoardRolls = {
    roll(data, options) {
      const subject = Rules.validate(structuredClone(data));
      RollUI.d20({
        ...options,
        share: false,
        environment: {
          state: subject,
          modal: Board.rollModal,
          die: dice,
          d20: value => Equipment.adjustD20(subject, value ?? dice(), dice),
          commit: (label, change) => {
            change(subject);
            Board.saveDoorResources(subject, label);
          },
          show: () => {},
        },
      });
    },
  };
})();
