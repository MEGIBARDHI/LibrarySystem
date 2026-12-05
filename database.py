import sqlite3

def get_connection(db_path="librarySystem.db"):
    con = sqlite3.connect(db_path, check_same_thread=False)
    con.execute("PRAGMA foreign_keys=ON")
    return con


def initialize_database():
    con = get_connection()
    cur = con.cursor()

    # libraryItems
    cur.execute("""CREATE TABLE IF NOT EXISTS libraryItems(
         id INTEGER PRIMARY KEY,
         title TEXT )
         """)
    
    columns = [row[1] for row in cur.execute(
    "PRAGMA table_info(libraryItems)"
    ).fetchall()]

    if "is_deleted" not in columns:
        cur.execute("""
        ALTER TABLE libraryItems
        ADD COLUMN is_deleted INTEGER DEFAULT 0
    """)

    cur.execute("""
    INSERT OR IGNORE INTO libraryItems (id, title) VALUES
    (1, "Python Basics"),
    (2, "Learn C#"),
    (3, "SQL Fundamentals"),
    (4, "Web Development"),
    (5, "Tech Monthly")
""")
    

    # books

    cur.execute("""CREATE TABLE IF NOT EXISTS books(
         id INTEGER PRIMARY KEY,
         author TEXT,
         isbn TEXT,
         FOREIGN KEY (id) REFERENCES libraryItems(id) )
         """)

    cur.execute("""
   INSERT OR IGNORE INTO books VALUES
   (1,"John Smith", "ISBN001"),
   (2, "Anna Brown", "ISBN002"),
   (3,"Mark Lee", "ISBN003"),
   (4, "Emma White", "ISBN004")
""")
    

    # members
    cur.execute("""CREATE TABLE IF NOT EXISTS members(
     id INTEGER PRIMARY KEY,
     name TEXT)
""")
    cur.execute("""
    INSERT OR IGNORE INTO members VALUES
    (101, "Alice"),
    (102, "Bob"),
    (103, "Megi"),
    (104, "Ana")
""")
    

    # magazines
    cur.execute("""CREATE TABLE IF NOT EXISTS magazines(
        id INTEGER PRIMARY KEY,
        issue_number TEXT,
        FOREIGN KEY (id) REFERENCES libraryItems(id))
    """)
    cur.execute("""
     INSERT OR IGNORE INTO magazines VALUES
       (5,12)
""")
    

    # loans
    cur.execute("""CREATE TABLE IF NOT EXISTS loans(
      id INTEGER PRIMARY KEY,
      member_id INTEGER,
      item_id INTEGER,
      borrowed_date DATE,
      returned_date DATE,
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (item_id) REFERENCES libraryItems(id))
""")
    con.commit()
    con.close()
    
    
    
if __name__=="__main__":
    initialize_database()
    print("Db initialized successfully")   
    
    
    
    
    
    
    
   