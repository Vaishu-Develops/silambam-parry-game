const SAVE_KEY = 'silambamParry_save';

export type RankName = 'Maanavan' | 'Veeran' | 'Vaathiyaar' | 'Aasaan';

export interface SaveData {
  calibrationOffsetMs: number;
  hasCalibrated: boolean;
  xp: number;
  rank: RankName;
}

const DEFAULT_SAVE: SaveData = {
  calibrationOffsetMs: 0,
  hasCalibrated: false,
  xp: 0,
  rank: 'Maanavan'
};

/**
 * Simple localStorage wrapper for player settings and calibration offset.
 */
export class SaveSystem {
  public static load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        return { ...DEFAULT_SAVE };
      }
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        calibrationOffsetMs: parsed.calibrationOffsetMs ?? 0,
        hasCalibrated: parsed.hasCalibrated ?? false,
        xp: parsed.xp ?? 0,
        rank: parsed.rank ?? 'Maanavan'
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }

  public static save(data: SaveData): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
  }

  public static setCalibrationOffset(offsetMs: number): void {
    const data = SaveSystem.load();
    data.calibrationOffsetMs = offsetMs;
    data.hasCalibrated = true;
    SaveSystem.save(data);
  }

  public static addXp(amount: number): SaveData {
    const data = SaveSystem.load();
    data.xp += amount;
    if (data.xp >= 600) data.rank = 'Aasaan';
    else if (data.xp >= 300) data.rank = 'Vaathiyaar';
    else if (data.xp >= 120) data.rank = 'Veeran';
    else data.rank = 'Maanavan';
    SaveSystem.save(data);
    return data;
  }
}

