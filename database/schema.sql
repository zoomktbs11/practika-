PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS buildings(
 id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,address TEXT NOT NULL,description TEXT NOT NULL,
 UNIQUE(name,address));
CREATE TABLE IF NOT EXISTS floors(
 id INTEGER PRIMARY KEY AUTOINCREMENT,building_id INTEGER NOT NULL REFERENCES buildings ON DELETE CASCADE,
 floor_number INTEGER NOT NULL,name TEXT NOT NULL,image_data BLOB,image_mime TEXT,
 image_width INTEGER,image_height INTEGER, UNIQUE(building_id,floor_number));
CREATE TABLE IF NOT EXISTS nodes(
 id INTEGER PRIMARY KEY AUTOINCREMENT,floor_id INTEGER NOT NULL REFERENCES floors ON DELETE CASCADE,
 type TEXT NOT NULL CHECK(type IN ('entrance','room','corridor','stairs','elevator')),
 x REAL NOT NULL CHECK(x BETWEEN 0 AND 1), y REAL NOT NULL CHECK(y BETWEEN 0 AND 1),
 room_number TEXT NOT NULL DEFAULT '', name TEXT NOT NULL,description TEXT NOT NULL DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS room_number_on_floor ON nodes(floor_id,room_number) WHERE type='room';
CREATE TABLE IF NOT EXISTS edges(
 id INTEGER PRIMARY KEY AUTOINCREMENT,from_node_id INTEGER NOT NULL REFERENCES nodes ON DELETE CASCADE,
 to_node_id INTEGER NOT NULL REFERENCES nodes ON DELETE CASCADE,weight REAL NOT NULL CHECK(weight>0),
 CHECK(from_node_id<to_node_id), UNIQUE(from_node_id,to_node_id));
