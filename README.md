# Family circle

This is a simple website that shows a family tree
as a series of circles. The person who's family tree
you're looking at is in the middle, and for each
circle you move outwards, you go one generation up.

## Database

The website has an sqlite database which contains all the
information about the people displayed. It is read-only,
so the database must be updated locally before being
deployed. It supports pictures of the family members by
using a public s3 bucket.

## Running

To run the application, install the requirements:

    python -m venv env
    env/bin/pip install -r requirements.txt

Then run the application:

    env/bin/python web_app.py config.yaml
