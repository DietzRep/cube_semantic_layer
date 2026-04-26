SELECT
    product_id,
    product_name,
    manufacturer,
    brand,
    product_type,
    retail_price
FROM {{ ref('base_part') }}
