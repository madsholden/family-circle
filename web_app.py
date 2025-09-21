import cherrypy
import jinja2
import json
import os
import random
import sys
import yaml

from cherrypy._cpnative_server import CPHTTPServer

from db import Database
from person import Person
from image import Image


class Root:
    def __init__(self, config):
        self.env = jinja2.Environment(loader=jinja2.FileSystemLoader("templates"))
        self.db = Database()
        self.images = Image(config)

        self.api = Api(self.db)

    @cherrypy.expose
    def health(self):
        return "healthy"

    @cherrypy.expose
    def index(self):
        default_person = random.randint(3, 4)  # my kids
        raise cherrypy.HTTPRedirect("/tree/{}".format(default_person), 303)

    @cherrypy.expose
    def tree(self, person_id):
        p = Person.get(person_id, self.db)
        tmpl = self.env.get_template("tree.html")
        return tmpl.render(p=p)

    @cherrypy.expose
    def details(self, person_id):
        p = Person.get_with_details(person_id, self.db, self.images)
        tmpl = self.env.get_template("details.html")
        return tmpl.render(p=p)


class Api:
    def __init__(self, db):
        self.db = db

    @cherrypy.expose
    def person(self, person_id):
        p = Person.get_with_tree(int(person_id), self.db)
        if not p:
            raise cherrypy.HTTPError(404)
        return json.dumps(p.dto())


def load_config(path):
    with open(path) as f:
        here = os.path.dirname(os.path.realpath(__file__))
        content = f.read().replace("{{ here }}", here)
        return yaml.load(content, Loader=yaml.SafeLoader)


def main():
    if len(sys.argv) != 2:
        print("Usage: python web_app.py config.yaml")
        sys.exit(1)

    cherrypy.__version__ = ""
    config = load_config(sys.argv[1])
    cherrypy.config.update(config["server"])

    cherrypy.server.httpserver = CPHTTPServer(cherrypy.server)
    cherrypy.quickstart(Root(config), "/", config["app"])


if __name__ == "__main__":
    main()
