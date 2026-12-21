CREATE OR REPLACE VIEW item_roles (item_ref_id, role_code) AS
SELECT item_ref_id, 'FARM_CROP' FROM farm_crops
UNION ALL
SELECT item_ref_id, 'FARM_SEED' FROM farm_seeds
UNION ALL
SELECT DISTINCT item_ref_id, 'FARM_EXTRA_DROP' FROM farm_crop_extra_drops;
