/* ══════════════════════════════════════
   FamilySystem — Selbstversorgung
   ══════════════════════════════════════ */

class FamilySystem {
  constructor(scene) {
    this.scene = scene;
  }

  processDaily() {
    if (!G.family) G.family = { hunger: 100, satisfaction: 100 };

    let fed = false;
    const hasEgg = (G.products.ei || 0) >= 1;
    const hasMilk = (G.products.milch || 0) >= 1 || (G.products.ziegenmilch || 0) >= 1;

    if (hasEgg && hasMilk) {
      G.products.ei--;
      if ((G.products.milch || 0) >= 1) G.products.milch--;
      else G.products.ziegenmilch--;
      G.family.hunger = Math.min(100, G.family.hunger + 30);
      G.family.satisfaction = Math.min(100, G.family.satisfaction + 5);
      fed = true;
    } else if (hasEgg || hasMilk) {
      if (hasEgg) G.products.ei--;
      else if ((G.products.milch || 0) >= 1) G.products.milch--;
      else G.products.ziegenmilch--;
      G.family.hunger = Math.min(100, G.family.hunger + 15);
      fed = true;
    }

    G.family.hunger = Math.max(0, G.family.hunger - 20);

    if (!fed) {
      G.family.satisfaction = Math.max(0, G.family.satisfaction - 15);
      if (G.family.hunger < 30) {
        this.scene.showToast('🍽️ Familie hat Hunger!');
      }
    }

    // Auswirkung auf Tiere
    if (G.family.satisfaction < 50) {
      const penalty = Math.round((50 - G.family.satisfaction) / 10);
      for (const a of G.animals) {
        a.happy = Math.max(0, a.happy - penalty);
      }
    }
    if (G.family.satisfaction > 80) {
      for (const a of G.animals) {
        a.happy = Math.min(100, a.happy + 1);
      }
    }
  }
}
