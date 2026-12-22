import * as THREE from "three";
import type { StackPartRole } from "./modelParts";

export const STACK_TEXTURE_URLS = {
  board: "/models/stack-board.webp",
  boardSurface: "/models/stack-board-orm.webp",
  /** The display shows a real product: Brewscout, from the case study below. */
  screen: "/work/brewscout-explore.jpg",
} as const;

export type StackTextures = Record<keyof typeof STACK_TEXTURE_URLS, THREE.Texture>;

let texturesCache: Promise<StackTextures> | null = null;

export function loadStackTextures(): Promise<StackTextures> {
  if (!texturesCache) {
    const loader = new THREE.TextureLoader();
    const load = async (url: string, colour: boolean) => {
      const texture = await loader.loadAsync(url);
      texture.flipY = false; // glTF UVs start at the top left
      texture.anisotropy = 8;
      if (colour) {
        texture.colorSpace = THREE.SRGBColorSpace;
      }
      return texture;
    };
    texturesCache = Promise.all([
      load(STACK_TEXTURE_URLS.board, true),
      load(STACK_TEXTURE_URLS.boardSurface, false),
      load(STACK_TEXTURE_URLS.screen, true),
    ])
      .then(([board, boardSurface, screen]) => ({ board, boardSurface, screen }))
      .catch((error) => {
        texturesCache = null;
        throw error;
      });
  }
  return texturesCache;
}

export type StackMaterials = Record<StackPartRole, THREE.MeshStandardMaterial>;

function surface(color: string, metalness: number, roughness: number) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness });
}

export function createStackMaterials(textures: StackTextures): StackMaterials {
  return {
    aluminium: surface("#c9cbcc", 1, 0.34),
    steel: surface("#b4b7ba", 1, 0.26),
    casting: surface("#8d9193", 0.85, 0.5),
    platter: surface("#b3b7ba", 1, 0.13),
    spreader: surface("#b9bcbd", 1, 0.3),
    copper: surface("#c9713f", 1, 0.32),
    gold: surface("#e0b25f", 1, 0.3),
    tin: surface("#cfd1d1", 1, 0.38),
    glass: surface("#050607", 0, 0.08),
    screen: new THREE.MeshStandardMaterial({
      color: "#000000",
      roughness: 0.14,
      emissive: "#ffffff",
      emissiveMap: textures.screen,
      emissiveIntensity: 0.85,
      envMapIntensity: 0.4,
      toneMapped: false,
    }),
    lens: surface("#1b2a33", 0, 0.1),
    pcb: surface("#0c3640", 0, 0.55),
    board: new THREE.MeshStandardMaterial({
      map: textures.board,
      metalness: 1,
      metalnessMap: textures.boardSurface,
      roughness: 1,
      roughnessMap: textures.boardSurface,
    }),
    substrate: surface("#14505c", 0, 0.5),
    chip: surface("#1a1c1d", 0, 0.55),
    chipmark: surface("#6f7577", 0, 0.7),
    ferrite: surface("#3a3c3e", 0.2, 0.6),
    ceramic: surface("#a98d68", 0, 0.6),
    flex: surface("#b06a28", 0.1, 0.42),
    black: surface("#101112", 0, 0.5),
  };
}
