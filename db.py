import sqlite3

class Database:
    def __init__(self, file='fam.sqlite'):
        self.file = file

    def connect(self):
        conn = sqlite3.connect(self.file)
        conn.row_factory = sqlite3.Row
        return conn

    def cursor(self):
        return self.connect().cursor()
