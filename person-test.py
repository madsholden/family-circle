from db import Database
from person import Person

class PersonTest:
    def test_get(self):
        db = Database()
        p = Person.get(2, db)
        p.pretty()
        p = Person.get_with_details(2, db, None)
        p.pretty()
        p = Person.get_with_tree(2, db)
        p.pretty()

if __name__ == '__main__':
    PersonTest().test_get()
