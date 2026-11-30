import { Geom } from "phaser";
import { playSound } from "../sounds";
import { paintedBox } from "./FirecometTrack";

// Power drops (NOTES.md -> Enemies & Waves -> Power drops). One numbered
// alien of a wave drops one when shot, out of its explosion, as in Katakis
// (Thomas, 2026-11-15); a big one-off (the ember ring, a rock) when it is
// destroyed. A drop
// drifts left at a steady pace and never up or down, so the ship has to fly
// to it; missed, it drifts off the left edge. The player's shots pass
// through it.
//
// Four kinds, alike in every way but the icon and what catching one does:
// "bullets" switches on double bullets (Player.startDouble), "shield" the
// spinning shield (Player.startShield), "speed" a faster mouse
// (Player.startSpeed), "missile" the seeking missile (Player.startMissile).
const KINDS = {
    bullets: { key: "powerup-bullets", tag: "powerup-bullet-spin", start: "startDouble" },
    shield: { key: "powerup-shield", tag: "powerup-shield-spin", start: "startShield" },
    speed: { key: "powerup-speed", tag: "powerup-speed-spin", start: "startSpeed" },
    missile: { key: "powerup-missile", tag: "powerup-missile-spin", start: "startMissile" }
};

// 24x24 native, drawn at 3x like everything else: 72px on screen.
const POWERUP_SCALE = 3;

// px/s, right to left: slow and steady.
const SPEED = 140;

// Caught, a drop flashes once in FLASH_COLOUR (Phaser's fill tint) for
// FLASH_MS, drifting on and no longer catchable, then it is gone, with no
// fade; its power and sound come at once, at the catch (Thomas, 2026-11-29).
// Tried and dropped the same day: a staircase of alpha steps to zero, in
// white and in its own colours (1, 0.67, 0.33 at 70 ms each). FLASH_MS is a
// placeholder to tune by playing.
const FLASH_COLOUR = 0xffffff;
const FLASH_MS = 100;

export class PowerUps {

    scene = null;
    drops = [];
    hit_box = null;

    constructor(scene) {
        this.scene = scene;
        this.hit_box = paintedBox(scene, "powerup-bullets");

        // Dropped once fully past the left edge.
        this.end_x = -12 * POWERUP_SCALE;
    }

    // A drop appears at (x, y), where the alien that drops it blew up.
    spawn(x, y, kind = "bullets") {
        const { key, tag } = KINDS[kind];
        const drop = this.scene.add.sprite(x, y, key);
        drop.setScale(POWERUP_SCALE);
        drop.play({ key: tag, repeat: -1 });
        drop.kind = kind;

        this.drops.push(drop);
    }

    update(delta, player) {
        const step = delta / 1000;
        const box = new Geom.Rectangle();

        this.drops = this.drops.filter((drop) => {
            drop.x -= SPEED * step;

            if (drop.x < this.end_x) {
                drop.destroy();
                return false;
            }

            // Caught already: its flash runs out, then it is gone.
            if (drop.flash_left !== undefined) {
                drop.flash_left -= delta;

                if (drop.flash_left <= 0) {
                    drop.destroy();
                    return false;
                }

                return true;
            }

            box.setTo(
                drop.x + this.hit_box.x * POWERUP_SCALE,
                drop.y + this.hit_box.y * POWERUP_SCALE,
                this.hit_box.w * POWERUP_SCALE,
                this.hit_box.h * POWERUP_SCALE
            );

            // Caught: the power and sound now, then the flash (FLASH_MS).
            if (player.touches(box)) {
                player[KINDS[drop.kind].start]();
                playSound(this.scene, "player-powerup");
                drop.setTintFill(FLASH_COLOUR);
                drop.flash_left = FLASH_MS;
            }

            return true;
        });
    }

}
