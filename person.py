import collections
import sqlite3
import sys

from cherrypy import log

row_names = """
        p.id, p.name, p.gender, p.mother_id, p.father_id, p.year_of_birth,
        p.month_of_birth, p.day_of_birth, p.year_of_death, p.month_of_death,
        p.day_of_death, p.info, p.dead"""

month_names = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]


class Person:
    def __init__(self):
        self.person_id = None
        self.name = None
        self.date_of_birth = None
        self.dead = None
        self.date_of_death = None
        self.gender = None
        self.mother = None
        self.mother_id = None
        self.father = None
        self.father_id = None
        self.children = []
        self.siblings = []
        self.partners = []
        self.info = None
        self.images = None

    @staticmethod
    def date_to_string(dt):
        year, month, day = dt
        if month and day:
            return "{} {} {}".format(day, month_names[month - 1], year)
        return str(year)

    def pretty_date_of_birth(self):
        return self.date_to_string(self.date_of_birth)

    def pretty_date_of_death(self):
        return self.date_to_string(self.date_of_death)

    def dto(self):
        members = []
        if self.mother:
            mother_members = self.mother.with_family_path([0])
            members.extend(mother_members)
        if self.father:
            father_members = self.father.with_family_path([1])
            members.extend(father_members)
        return {
            "self": {
                "name": self.name,
                "gender": self.gender,
                "id": self.person_id,
                "date_of_birth": self.date_of_birth,
                "date_of_death": self.date_of_death,
                "info": self.info,
                "dead": self.dead,
            },
            "tree": members,
        }

    def with_family_path(self, path):
        members = [
            {
                "name": self.name,
                "gender": self.gender,
                "id": self.person_id,
                "date_of_birth": self.date_of_birth,
                "date_of_death": self.date_of_death,
                "dead": self.dead,
                "path": path,
            }
        ]
        if self.mother:
            mother_members = self.mother.with_family_path(path + [0])
            members.extend(mother_members)
        if self.father:
            father_members = self.father.with_family_path(path + [1])
            members.extend(father_members)
        return members

    def pretty(self):
        print(self.name)
        print(self.date_of_birth)
        if self.father:
            print("Father: {}".format(self.father.name))
        if self.mother:
            print("Mother: {}".format(self.mother.name))
        for child in self.children:
            print("Child: {}".format(child.name))

    def __repr__(self):
        return "{}: {} ({} {})".format(
            self.person_id, self.name, self.father_id, self.mother_id
        )

    @classmethod
    def create(cls, row, images):
        p = Person()
        p.person_id = row["id"]
        p.name = row["name"]
        p.gender = row["gender"]
        p.mother_id = row["mother_id"]
        p.father_id = row["father_id"]
        p.date_of_birth = (
            row["year_of_birth"],
            row["month_of_birth"],
            row["day_of_birth"],
        )
        p.date_of_death = (
            row["year_of_death"],
            row["month_of_death"],
            row["day_of_death"],
        )
        p.info = row["info"]
        p.dead = row["dead"]
        img = row['images'].split(',') if 'images' in row.keys() and row['images'] else []
        if images != None:
            p.images = [images.generate_url(image_id) for image_id in img]
        return p

    @classmethod
    def get_with_details(cls, person_id, db, images):
        cur = db.cursor()
        sql = """
            with you as (
                select 'you' as title, you.*,
                    group_concat(i.image_id) as images
                from people you
                left join person_images i on (you.id = i.person_id)
                where you.id = ?
                group by you.id
            )
            select *
            from you
            union all
            select 'father', father.*, null
            from people father
            where father.id in (select father_id from you)
            union all
            select 'mother', mother.*, null
            from people mother
            where mother.id in (select mother_id from you)
            union all
            select 'sibling', sibling.*, null
            from people sibling
            where (sibling.father_id in (select father_id from you)
                or sibling.mother_id in (select mother_id from you))
              and sibling.id not in (select id from you)
            union all
            select distinct 'partner', partner.*, null
            from people partner
            join people child on (child.mother_id = partner.id
                or child.father_id = partner.id)
            where partner.id not in (select id from you)
              and (child.father_id in (select id from you)
                or child.mother_id in (select id from you))
            union all
            select 'child', child.*, null
            from people child
            where child.father_id in (select id from you)
              or child.mother_id in (select id from you);"""
        cur.execute(sql, (person_id,))
        rows = cur.fetchall()
        result = [cls.create(row, images) for row in rows if row["title"] == "you"][
            0
        ]
        for row in rows:
            p = cls.create(row, images)
            if row["title"] == "father":
                result.father = p
            elif row["title"] == "mother":
                result.mother = p
            elif row["title"] == "sibling":
                result.siblings.append(p)
            elif row["title"] == "partner":
                result.partners.append(p)
            elif row["title"] == "child":
                result.children.append(p)
            elif row["title"] == "you":
                pass
            else:
                raise Exception("Unknown title: {}".format(row["title"]))

        return result

    @classmethod
    def get(cls, person_id, db):
        sql = (
            "select "
            + row_names
            + """
                from people p
                where p.id = ?"""
        )
        cur = db.cursor()
        cur.execute(sql, (person_id,))
        return cls.create(cur.fetchone(), None)

    @classmethod
    def get_with_tree(cls, person_id, db):
        father_id_to_children = collections.defaultdict(list)
        mother_id_to_children = collections.defaultdict(list)
        people = {}

        cur = db.cursor()
        sql = "select " + row_names + " from people p"
        cur.execute(sql, [])

        result = None

        for row in cur:
            person = Person.create(row, None)

            if person.person_id == person_id:
                result = person

            if person.father_id in people:
                person.father = people[person.father_id]

            if person.mother_id in people:
                person.mother = people[person.mother_id]

            for child in father_id_to_children[person.person_id]:
                child.father = person

            for child in mother_id_to_children[person.person_id]:
                child.mother = person

            father_id_to_children[person.father_id].append(person)
            mother_id_to_children[person.mother_id].append(person)
            people[person.person_id] = person

        return result
