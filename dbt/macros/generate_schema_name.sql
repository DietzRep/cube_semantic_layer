-- dbt/macros/generate_schema_name.sql
-- Overrides dbt's default schema naming to use the custom schema name as-is,
-- without prepending the target schema (which would produce e.g. "main_marts").


{% macro generate_schema_name(custom_schema_name, node) -%}
    {%- if custom_schema_name is none -%}
        {{ target.schema }}
    {%- else -%}
        {{ custom_schema_name | trim }}
    {%- endif -%}
{%- endmacro %}
