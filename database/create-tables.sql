CREATE TABLE people (
    id integer primary key,
    name text,
    gender integer,
    info text,
    year_of_birth integer,
    month_of_birth integer,
    day_of_birth integer,
    dead integer,
    year_of_death integer,
    month_of_death integer,
    day_of_death integer,
    mother_id integer,
    father_id integer,
    FOREIGN KEY(mother_id) REFERENCES people(id),
    FOREIGN KEY(father_id) REFERENCES people(id)
);


CREATE TABLE person_images (
    person_id integer,
    image_id integer,
    FOREIGN KEY(person_id) REFERENCES people(id)
);
