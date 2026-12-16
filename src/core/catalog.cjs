// ARK key names are deliberately retained in every locale, so admins can search the wiki.
// Unknown/mod keys and repeated tuple entries remain editable in the lossless INI editor.
const catalog=[];
function add(file,section,group,type,keys,defaultValue) {
  for(const key of keys.split(/\s+/).filter(Boolean))catalog.push({file,section,group,type,key,default:defaultValue,source:'https://ark.wiki.gg/wiki/Server_configuration'});
}
const gus='GameUserSettings.ini', game='Game.ini', settings='ServerSettings',mode='/script/shootergame.shootergamemode';
add(gus,settings,'rates','number',`XPMultiplier TamingSpeedMultiplier HarvestAmountMultiplier HarvestHealthMultiplier ResourcesRespawnPeriodMultiplier PlayerCharacterWaterDrainMultiplier PlayerCharacterFoodDrainMultiplier PlayerCharacterStaminaDrainMultiplier PlayerCharacterHealthRecoveryMultiplier DinoCharacterFoodDrainMultiplier DinoCharacterStaminaDrainMultiplier DinoCharacterHealthRecoveryMultiplier DinoDamageMultiplier PlayerDamageMultiplier StructureDamageMultiplier PlayerResistanceMultiplier DinoResistanceMultiplier StructureResistanceMultiplier DayCycleSpeedScale DayTimeSpeedScale NightTimeSpeedScale DinoCountMultiplier`,1);
add(gus,settings,'rules','boolean',`ServerPVE ServerHardcore ServerCrosshair ShowMapPlayerLocation AllowThirdPersonPlayer AllowCaveBuildingPvE AllowFlyerCarryPvE AlwaysAllowStructurePickup AlwaysNotifyPlayerJoined AlwaysNotifyPlayerLeft DisableStructureDecayPvE DisableDinoDecayPvE PreventOfflinePvP PreventDownloadSurvivors PreventDownloadItems PreventDownloadDinos NoTributeDownloads PreventUploadSurvivors PreventUploadItems PreventUploadDinos PreventTribeAlliances PreventDiseases NonPermanentDiseases AllowHitMarkers ShowFloatingDamageText EnablePvPGamma DisablePvEGamma AllowAnyoneBabyImprintCuddle AllowRaidDinoFeeding AllowCaveBuildingPvP AllowMultipleAttachedC4 OverrideStructurePlatformPrevention PvEAllowStructuresAtSupplyDrops`,false);
add(gus,settings,'rules','number',`DifficultyOffset OverrideOfficialDifficulty MaxTamedDinos TheMaxStructuresInRange PerPlatformMaxStructuresMultiplier StructurePreventResourceRadiusMultiplier PvEStructureDecayPeriodMultiplier PvEDinoDecayPeriodMultiplier AutoDestroyOldStructuresMultiplier MaxPlatformSaddleStructureLimit KickIdlePlayersPeriod AutoSavePeriodMinutes ItemStackSizeMultiplier StructurePickupTimeAfterPlacement StructurePickupHoldDuration AllowCrateSpawnsOnTopOfStructures BanListURLUpdateInterval`,undefined);
add(gus,settings,'network','boolean','RCONEnabled ServerAdminLogging',false);
add(gus,settings,'network','number','RCONPort RCONServerGameLogBuffer',undefined);
add(gus,settings,'network','password','ServerAdminPassword ServerPassword','');
add(gus,'SessionSettings','network','text','SessionName','');
add(gus,'MessageOfTheDay','rules','text','Message','');
add(gus,'MessageOfTheDay','rules','number','Duration',20);
add(game,mode,'breeding','number',`MatingIntervalMultiplier MatingSpeedMultiplier EggHatchSpeedMultiplier BabyMatureSpeedMultiplier BabyFoodConsumptionSpeedMultiplier BabyCuddleIntervalMultiplier BabyCuddleGracePeriodMultiplier BabyCuddleLoseImprintQualitySpeedMultiplier BabyImprintAmountMultiplier BabyImprintingStatScaleMultiplier LayEggIntervalMultiplier`,1);
add(game,mode,'rates','number',`CropGrowthSpeedMultiplier CropDecaySpeedMultiplier FuelConsumptionIntervalMultiplier HairGrowthSpeedMultiplier PoopIntervalMultiplier KillXPMultiplier HarvestXPMultiplier CraftXPMultiplier GenericXPMultiplier SpecialXPMultiplier ExplorerNoteXPMultiplier BossKillXPMultiplier AlphaKillXPMultiplier WildKillXPMultiplier CaveKillXPMultiplier TamedKillXPMultiplier UnclaimedKillXPMultiplier FishingLootQualityMultiplier SupplyCrateLootQualityMultiplier GlobalSpoilingTimeMultiplier GlobalItemDecompositionTimeMultiplier GlobalCorpseDecompositionTimeMultiplier CraftingSkillBonusMultiplier PlayerHarvestingDamageMultiplier DinoHarvestingDamageMultiplier TamedDinoCharacterFoodDrainMultiplier WildDinoCharacterFoodDrainMultiplier PassiveTameIntervalMultiplier TamedDinoTorporDrainMultiplier WildDinoTorporDrainMultiplier ResourceNoReplenishRadiusPlayers ResourceNoReplenishRadiusStructures`,1);
add(game,mode,'rules','boolean',`bAllowUnlimitedRespecs bUseSingleplayerSettings bDisableFriendlyFire bPvEDisableFriendlyFire bDisableLootCrates bAllowCustomRecipes bAutoUnlockAllEngrams bAllowFlyerSpeedLeveling bAllowSpeedLeveling bDisableStructurePlacementCollision bUseCorpseLocator bDisableDinoRiding bDisableDinoTaming bDisableDinoBreeding bDisableDinoEggLaying bDisableDinoMateBoost bDisableImprintDinoBuff bAllowPlatformSaddleMultiFloors bPvEAllowTribeWar bPvEAllowTribeWarCancel bDisableGenesisMissions bShowCreativeMode bAutoPvETimer bAutoPvEUseSystemTime bIncreasePvPRespawnInterval bAllowUnclaimDinos bOnlyAllowSpecifiedEngrams bDisablePhotoMode`,false);
add(game,mode,'rules','number',`MaxNumberOfPlayersInTribe MaxAlliancesPerTribe MaxTribesPerAlliance OverrideMaxExperiencePointsPlayer OverrideMaxExperiencePointsDino StructureDamageRepairCooldown PvPZoneStructureDamageMultiplier IncreasePvPRespawnIntervalCheckPeriod IncreasePvPRespawnIntervalMultiplier IncreasePvPRespawnIntervalBaseAmount AutoPvEStartTimeSeconds AutoPvEStopTimeSeconds MaxPersonalTamedDinos PersonalTamedDinosSaddleStructureCost LimitGeneratorsNum LimitGeneratorsRange PhotoModeRangeLimit`,undefined);
add(game,mode,'advanced','text',`ConfigOverrideItemCraftingCosts ConfigOverrideItemMaxQuantity ConfigOverrideSupplyCrateItems OverrideNamedEngramEntries OverrideEngramEntries EngramEntryAutoUnlocks DinoSpawnWeightMultipliers ConfigAddNPCSpawnEntriesContainer ConfigSubtractNPCSpawnEntriesContainer ConfigOverrideNPCSpawnEntriesContainer NPCReplacements DinoClassDamageMultipliers DinoClassResistanceMultipliers TamedDinoClassDamageMultipliers TamedDinoClassResistanceMultipliers TamedDinoClassStaminaMultipliers HarvestResourceItemAmountClassMultipliers PreventDinoTameClassNames PreventDinoClassNames AllowedDinoClassNamesOverride OverridePlayerLevelEngramPoints LevelExperienceRampOverrides`,'');
for(const base of ['PerLevelStatsMultiplier_Player','PerLevelStatsMultiplier_DinoWild','PerLevelStatsMultiplier_DinoTamed','PerLevelStatsMultiplier_DinoTamed_Add','PerLevelStatsMultiplier_DinoTamed_Affinity','PlayerBaseStatMultipliers'])
  for(let i=0;i<12;i++)catalog.push({file:game,section:mode,group:'stats',type:'number',key:`${base}[${i}]`,source:'https://ark.wiki.gg/wiki/Server_configuration'});
// Official ASA map packages. `paid` marks premium DLC maps: the server needs nothing extra,
// but players must own the DLC to play/tame there (Dragontopia: see https://ark.wiki.gg/wiki/Dragontopia).
const mapInfo=[
  {id:'TheIsland_WP',name:'The Island'},
  {id:'TheCenter_WP',name:'The Center'},
  {id:'ScorchedEarth_WP',name:'Scorched Earth'},
  {id:'Ragnarok_WP',name:'Ragnarok'},
  {id:'Aberration_WP',name:'Aberration'},
  {id:'Extinction_WP',name:'Extinction'},
  {id:'Valguero_WP',name:'Valguero'},
  {id:'Astraeos_WP',name:'Astraeos',paid:true},
  {id:'Genesis_WP',name:'Genesis'},
  {id:'LostColony_WP',name:'Lost Colony',paid:true},
  {id:'Dragontopia_WP',name:'Dragontopia',paid:true},
  {id:'BobsMissions_WP',name:'Club ARK (Bob\'s Missions)'}
];
const maps=mapInfo.map(m=>m.id);
// Friendly label for any map package, including custom/mod maps (e.g. MyMap_WP -> My Map).
function mapLabel(id){const known=mapInfo.find(m=>m.id.toLowerCase()===String(id||'').toLowerCase());return known?known.name:String(id||'').replace(/_WP$/i,'').replace(/([a-z])([A-Z])/g,'$1 $2');}
// Only switches explicitly marked ASA by the wiki are offered here. Custom switches remain available.
const flags=['NoBattlEye','NoWildBabies','AutoDestroyStructures','EnableIdlePlayerKick','servergamelog','servergamelogincludetribelogs','ServerRCONOutputTribeLogs','AlwaysTickDedicatedSkeletalMeshes','DisableCustomCosmetics','DoCustomCosmeticValidation','NoTransferFromFiltering','ServerUseEventColors','UseServerNetSpeedCheck','UnstasisDinoObstructionCheck','StasisKeepControllers','disabledinonetrangescaling'];
module.exports={catalog,maps,mapInfo,mapLabel,flags};
