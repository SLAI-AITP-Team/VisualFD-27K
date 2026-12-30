-- Calendar days in Beijing time. Every period independently deduplicates IPs.
SELECT count(DISTINCT visitor) AS unique_ips, coalesce(sum(views), 0) AS page_views FROM visits;
SELECT day, count(*) AS unique_ips, sum(views) AS page_views
FROM visits GROUP BY day ORDER BY day DESC LIMIT 30;
SELECT date(day, 'weekday 0', '-6 days') AS monday, count(DISTINCT visitor) AS unique_ips,
       sum(views) AS page_views FROM visits GROUP BY monday ORDER BY monday DESC LIMIT 12;
SELECT substr(day, 1, 7) AS month, count(DISTINCT visitor) AS unique_ips,
       sum(views) AS page_views FROM visits GROUP BY month ORDER BY month DESC LIMIT 12;
-- First observed source and region per IP per day.
SELECT source, count(DISTINCT visitor) AS unique_ips FROM visits GROUP BY source ORDER BY unique_ips DESC;
SELECT region, count(DISTINCT visitor) AS unique_ips FROM visits GROUP BY region ORDER BY unique_ips DESC;
