import {ImageSourcePropType} from 'react-native';
import {GameCardSpec} from '../../game/gameTypes';

// This file belongs in src/components/cards/.
const T = {
  infantry: require('../../../sprites/cards/tags/trimmed/InfantryCardlTag.png'),
  armor: require('../../../sprites/cards/tags/trimmed/TechCardTag.png'),
  artillery: require('../../../sprites/cards/tags/trimmed/ArtilleryCardTag.png'),
  aircraft: require('../../../sprites/cards/tags/trimmed/AirforceDetailTag.png'),
  support: require('../../../sprites/cards/tags/trimmed/SupportDetailTag.png'),
  usa: require('../../../sprites/cards/tags/trimmed/USACardTag.png'),
  wpra: require('../../../sprites/cards/tags/trimmed/WPRACardTag.png'),
  fff: require('../../../sprites/cards/tags/trimmed/FFFCardTag.png'),
  hrma: require('../../../sprites/cards/tags/trimmed/HRMACardTag.png'),
};
const D = {
  infantry: require('../../../sprites/cards/tags/trimmed/InfantryDetailTag.png'),
  armor: require('../../../sprites/cards/tags/trimmed/TechDetailTag.png'),
  artillery: require('../../../sprites/cards/tags/trimmed/ArtilleryDetailTag.png'),
  aircraft: require('../../../sprites/cards/tags/trimmed/AirforceDetailTag.png'),
  support: require('../../../sprites/cards/tags/trimmed/SupportDetailTag.png'),
  usa: require('../../../sprites/cards/tags/trimmed/USADetailTag.png'),
  wpra: require('../../../sprites/cards/tags/trimmed/WPRADetailTag.png'),
  fff: require('../../../sprites/cards/tags/trimmed/FFFDetailTag.png'),
  hrma: require('../../../sprites/cards/tags/trimmed/HRMADetailTag.png'),
};

export const frames = {
  field: require('../../../sprites/cards/frames/cardFrame.png'),
  detail: require('../../../sprites/cards/frames/cardFrameDetail.png'),
};

// Empty on purpose: missing art displays the card name. Add only files that exist.
// Never use require(dynamicPath): Metro resolves local images during bundling.
export const unitArt: Record<string, ImageSourcePropType> = {
  // tank: require('../../../sprites/cards/units/tank.png'),
};
export const commanderArt: Record<string, ImageSourcePropType> = {};
export const specialArt: Record<string, ImageSourcePropType> = {};

export function artFor(card: GameCardSpec): ImageSourcePropType | undefined {
  return card.role === 'GENERAL' ? commanderArt[card.id] :
    card.role === 'SPECIAL' ? specialArt[card.id] : unitArt[card.id];
}

export function tagsFor(card: GameCardSpec, detail = false) {
  const t = detail ? D : T;
  const unit = card.unitType === 'ARMOR' ? t.armor :
    card.unitType === 'ARTILLERY' ? t.artillery :
    card.unitType === 'AIRCRAFT' ? t.aircraft : t.infantry;
  const faction = card.faction === 'USA' ? t.usa :
    card.faction === 'FFF' ? t.fff : card.faction === 'HRMA' ? t.hrma : t.wpra;
  return {unit, faction, support: card.support ? t.support : undefined};
}

const typeLabels: Record<string,string> = {
  INFANTRY: 'Пехотное подразделение', ARMOR: 'Бронетехника',
  ARTILLERY: 'Артиллерия', AIRCRAFT: 'Воздушное звено',
};
export const typeLabel = (type:string) => typeLabels[type] ?? type;

const factionLabels: Record<string,string> = {
  WPRA: 'РККА СССР', USA: 'Армия США', FFF: 'Свободная Франция', HRMA: 'Британская армия',
};
export const factionLabel = (faction:string) => factionLabels[faction] ?? faction;
