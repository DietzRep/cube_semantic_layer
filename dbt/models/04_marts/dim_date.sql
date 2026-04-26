WITH date_spine AS (
    SELECT unnest(
        generate_series(DATE '2022-01-01', DATE '2028-12-31', INTERVAL 1 DAY)
    )::date AS date
)

SELECT
    -- Surrogate key: YYYYMMDD integer
    CAST(strftime(date, '%Y%m%d') AS INTEGER)          AS date_id,
    date,

    -- Year / quarter / month
    YEAR(date)                                          AS year,
    QUARTER(date)                                       AS quarter,
    MONTH(date)                                         AS month,
    strftime(date, '%B')                                AS month_name,

    -- ISO week — enables yyyy/ww queries in Cube / Metabase
    CAST(strftime(date, '%G') AS INTEGER)               AS iso_year,
    CAST(strftime(date, '%V') AS INTEGER)               AS iso_week,
    strftime(date, '%G') || '/' || strftime(date, '%V') AS year_week,

    -- Day
    DAYOFWEEK(date)                                     AS day_of_week,   -- 0=Sun … 6=Sat
    strftime(date, '%A')                                AS day_name,
    DAYOFWEEK(date) IN (0, 6)                           AS is_weekend,

    -- Season (northern hemisphere)
    CASE MONTH(date)
        WHEN 12 THEN 'Winter' WHEN 1 THEN 'Winter' WHEN 2 THEN 'Winter'
        WHEN 3  THEN 'Spring' WHEN 4 THEN 'Spring' WHEN 5 THEN 'Spring'
        WHEN 6  THEN 'Summer' WHEN 7 THEN 'Summer' WHEN 8 THEN 'Summer'
        ELSE 'Autumn'
    END                                                 AS season

FROM date_spine
ORDER BY date
