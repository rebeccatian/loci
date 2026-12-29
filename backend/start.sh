set -e
python manage.py collectstatic --noinput --verbosity 0
(
  while true; do
    python manage.py purge_coordinates || echo "Coordinate cleanup failed" >&2
    sleep 43200
  done
) &
exec gunicorn config.wsgi:application --bind "0.0.0.0:$PORT" --workers 1 --threads 2 --timeout 120
