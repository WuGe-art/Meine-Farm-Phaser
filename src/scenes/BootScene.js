/* ══════════════════════════════════════
   BootScene — Asset Loading
   ══════════════════════════════════════ */

class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // ─── Ladebalken ───
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRoundedRect(width / 2 - 160, height / 2 - 25, 320, 50, 10);

    const progressBar = this.add.graphics();

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Farm wird geladen...', {
      font: '20px Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x24a56a, 1);
      progressBar.fillRoundedRect(width / 2 - 150, height / 2 - 15, 300 * value, 30, 8);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // ─── Isometric Farm Tiles (Kenney Isometric Miniature Farm — S direction) ───
    const isoPath = 'assets/isometric-miniature-farm/Isometric/';

    // Ground
    this.load.image('dirt', isoPath + 'dirt_S.png');
    this.load.image('dirtFarmland', isoPath + 'dirtFarmland_S.png');

    // Crops
    this.load.image('corn', isoPath + 'corn_S.png');
    this.load.image('cornYoung', isoPath + 'cornYoung_S.png');

    // Fences
    this.load.image('fenceLow', isoPath + 'fenceLow_S.png');
    this.load.image('fenceLowBroken', isoPath + 'fenceLowBroken_S.png');
    this.load.image('fenceHigh', isoPath + 'fenceHigh_S.png');
    this.load.image('fenceHighBroken', isoPath + 'fenceHighBroken_S.png');

    // Hay
    this.load.image('hay', isoPath + 'hay_S.png');
    this.load.image('hayBales', isoPath + 'hayBales_S.png');
    this.load.image('hayBalesStacked', isoPath + 'hayBalesStacked_S.png');

    // Building parts — walls
    this.load.image('woodWall', isoPath + 'woodWall_S.png');
    this.load.image('woodWallDoorClosed', isoPath + 'woodWallDoorClosed_S.png');
    this.load.image('woodWallDoorOpen', isoPath + 'woodWallDoorOpen_S.png');
    this.load.image('woodWallDoorway', isoPath + 'woodWallDoorway_S.png');
    this.load.image('woodWallEmpty', isoPath + 'woodWallEmpty_S.png');
    this.load.image('woodWallGateClosed', isoPath + 'woodWallGateClosed_S.png');
    this.load.image('woodWallGateOpen', isoPath + 'woodWallGateOpen_S.png');
    this.load.image('woodWallGateway', isoPath + 'woodWallGateway_S.png');
    this.load.image('woodWallHole', isoPath + 'woodWallHole_S.png');
    this.load.image('woodWallWindow', isoPath + 'woodWallWindow_S.png');
    this.load.image('woodWallWindowGlass', isoPath + 'woodWallWindowGlass_S.png');
    this.load.image('woodWallSupport', isoPath + 'woodWallSupport_S.png');

    // Building parts — roofs
    this.load.image('roof', isoPath + 'roof_S.png');
    this.load.image('roofSingle', isoPath + 'roofSingle_S.png');
    this.load.image('roofSingleWall', isoPath + 'roofSingleWall_S.png');

    // Building parts — misc
    this.load.image('planks', isoPath + 'planks_S.png');
    this.load.image('planksHigh', isoPath + 'planksHigh_S.png');
    this.load.image('sack', isoPath + 'sack_S.png');
    this.load.image('sacksCrate', isoPath + 'sacksCrate_S.png');

    // Chimney
    this.load.image('chimneyBase', isoPath + 'chimneyBase_S.png');
    this.load.image('chimneyTop', isoPath + 'chimneyTop_S.png');

    // Ladders
    this.load.image('ladderStand', isoPath + 'ladderStand_S.png');

    // ─── Angle-view assets (same filenames, different folder) ───
    const anglePath = 'assets/isometric-miniature-farm/Angle/';
    this.load.image('angle-woodWallDoorClosed', anglePath + 'woodWallDoorClosed_S.png');
    this.load.image('angle-roof', anglePath + 'roof_S.png');
    this.load.image('angle-hay', anglePath + 'hay_S.png');

    // ─── Animals (Kenney Animal Pack — Round) ───
    const animalPath = 'assets/animal-pack/PNG/Round/';
    this.load.image('pig', animalPath + 'pig.png');
    this.load.image('rabbit', animalPath + 'rabbit.png');
    this.load.image('penguin', animalPath + 'penguin.png');
    this.load.image('parrot', animalPath + 'parrot.png');
    this.load.image('elephant', animalPath + 'elephant.png');

    // ─── UI (Kenney UI Pack — Green) ───
    const uiPath = 'assets/ui-pack/PNG/Green/Default/';
    this.load.image('btn-green', uiPath + 'button_rectangle_depth_flat.png');
    this.load.image('btn-green-border', uiPath + 'button_rectangle_depth_border.png');
  }

  create() {
    this.scene.start('MenuScene');
  }
}
