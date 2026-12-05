import sqlite3
from LibraryItem import Book, Magazine 
from Member import Member
from CustomExceptions import ItemNotFound, LoanLimitReached, ItemUnavailable


#Get one item

def get_item(con, item_id):
    cur = con.cursor()
    cur.execute('''SELECT lt.id, lt.title, b.author, b.isbn    
      FROM books b
      JOIN libraryItems lt ON lt.id=b.id
      WHERE b.id=?''',(item_id,))
    row=cur.fetchone()

    if row is not None:
        available=is_item_available(con, item_id)
        book=Book(row[0], row[1],available, row[2],row[3])
        return book


    
    cur.execute('''SELECT lt.id, lt.title, m.issue_number
        FROM magazines m
        JOIN libraryItems lt ON lt.id=m.id
        WHERE m.id=?''',(item_id,))
    row=cur.fetchone()


    if row is not None:
      available=is_item_available(con, item_id)
      magazine=Magazine(row[0], row[1], available, row[2])
      return magazine

    return None

# Available item
def is_item_available(con, item_id):
    cur=con.cursor()

    cur.execute('''SELECT *
    FROM loans
    WHERE item_id=?
    AND returned_date IS NULL''',(item_id,))

    row=cur.fetchone()
    return row is None

#Get all items
def get_all_items(con):
    cur=con.cursor()

    cur.execute('''SELECT *
         FROM libraryItems
         WHERE is_deleted = 0''')
    
    rows=cur.fetchall()


    items=[]
    for row in rows:
        item=get_item(con,row[0])
        if isinstance(item, Book):
             items.append(item) 
        elif isinstance(item, Magazine): 
              items.append(item)
    return items      


#Get one member
def get_member(con, member_id):
    cur=con.cursor()
    cur.execute('''SELECT id, name
        FROM members
        WHERE id=?''',(member_id,))
    row=cur.fetchone()    

    if row is not None:
        items = borrowed_items(con, member_id)
         
        member=Member(row[0], row[1],items)
        return member
    return None


#Get all members
def get_all_members(con):
      cur=con.cursor()
      cur.execute('''SELECT *
           FROM members
''')
      
      rows=cur.fetchall()

      members=[]
      for row in rows:
            member=get_member(con, row[0])
            members.append(member)
      return members      


#Get borrowed items
def borrowed_items(con, member_id):
      cur=con.cursor()
      cur.execute('''SELECT l.item_id, l.member_id
        FROM loans l
        WHERE returned_date is NULL
        AND member_id=?''',(member_id,))

      rows=cur.fetchall()

      borrowed_items=[]
      for row in rows:
            item=get_item(con, row[0])
            borrowed_items.append(item)
      return borrowed_items     


#Borrow an item

def borrow_item(con, member_id, item_id):
     cur=con.cursor()

     item=get_item(con, item_id)
     member=get_member(con, member_id)

     if item is None:
          raise ItemNotFound ("Item was not found.")
     
     if member is None:
          raise ItemNotFound ("Member was not found.")

     if isinstance(item, Magazine):
               item.borrow()
     
     if not is_item_available(con, item_id):
          raise ItemUnavailable ("Item is currently unavailable.")
     if not member.can_borrow():
          raise LoanLimitReached("You have reached the maximum loan limit.")


     cur.execute('''INSERT INTO loans(member_id, item_id, borrowed_date, returned_date)
                 VALUES(?,?,date('now'),NULL)
    ''',(member_id, item_id))       

     con.commit()



#Return item

def return_item(con, member_id, item_id):
     cur=con.cursor()

     item=get_item(con, item_id)
     if item is None:
          raise ItemNotFound ("Item was not found.") 
      
     member=get_member(con, member_id)
     if member is None:
        raise ItemNotFound("Member was not found.") 
    
     cur.execute('''SELECT *
        FROM loans
        WHERE item_id=?
        AND member_id=?
        AND returned_date IS NULL''', (item_id, member_id))
     row = cur.fetchone()
        
     if row is None:
      return "This member has not borrowed this item."

     cur.execute('''UPDATE loans
             SET returned_date=date('now')
             WHERE returned_date IS NULL 
             AND item_id=?
             AND member_id=?
         ''',(item_id,member_id))

     con.commit()   
          
# Register member

def register_member(con, member_name):
    cur = con.cursor()

    try:
        cur.execute("""
            INSERT INTO members(name)
            VALUES(?)
        """, (member_name,))

        member_id = cur.lastrowid

        con.commit()

        return member_id

    except sqlite3.Error:
        con.rollback()
        raise
    
# Add book

def add_book(con, title, author, isbn):
    cur = con.cursor()

    try:
        cur.execute('''
            INSERT INTO libraryItems(title)
            VALUES(?)
        ''', (title,))

        book_id = cur.lastrowid

        cur.execute('''
            INSERT INTO books(id, author, isbn)
            VALUES(?, ?, ?)
        ''', (book_id, author, isbn))

        con.commit()

        return book_id

    except sqlite3.Error:
        con.rollback()
        raise
    
    
    

# Add magazine

def add_magazine(con, title, issue_number):
    cur = con.cursor()

    try:
        cur.execute('''
            INSERT INTO libraryItems(title)
            VALUES(?)
        ''', (title,))

        magazine_id = cur.lastrowid

        cur.execute('''
            INSERT INTO magazines(id, issue_number)
            VALUES(?, ?)
        ''', (magazine_id, issue_number))

        con.commit()

        return magazine_id

    except sqlite3.Error:
        con.rollback()
        raise
    
    
# Delete member

def delete_member(con, member_id):
    cur = con.cursor()

    member = get_member(con, member_id)

    if member is None:
        raise ItemNotFound("Member was not found.")

    cur.execute("""
        SELECT COUNT(*)
        FROM loans
        WHERE member_id = ?
        AND returned_date IS NULL
    """, (member_id,))

    active_loans = cur.fetchone()[0]

    if active_loans > 0:
        raise ItemUnavailable(
            "Cannot delete a member who has unreturned items."
        )

    cur.execute("""
        DELETE FROM members
        WHERE id = ?
    """, (member_id,))

    con.commit()    
    

# Archive book

def delete_book(con, book_id):
    cur = con.cursor()

    item = get_item(con, book_id)

    if item is None or not isinstance(item, Book):
        raise ItemNotFound("Book was not found.")

    try:
        cur.execute("""
            UPDATE libraryItems
            SET is_deleted = 1
            WHERE id = ?
        """, (book_id,))

        con.commit()

    except sqlite3.Error:
        con.rollback()
        raise
    
    
# Archive magazine

def delete_magazine(con, magazine_id):
    cur = con.cursor()

    item = get_item(con, magazine_id)

    if item is None or not isinstance(item, Magazine):
        raise ItemNotFound("Magazine was not found.")

    try:
        cur.execute("""
            UPDATE libraryItems
            SET is_deleted = 1
            WHERE id = ?
        """, (magazine_id,))

        con.commit()

    except sqlite3.Error:
        con.rollback()
        raise       
    
    
    

# GET ARCHIVED ITEMS

def get_archived_items(con):
    cur = con.cursor()

    cur.execute("""
        SELECT id
        FROM libraryItems
        WHERE is_deleted = 1
    """)

    rows = cur.fetchall()

    archived_items = []

    for row in rows:
        item = get_item(con, row[0])

        if item is not None:
            archived_items.append(item)

    return archived_items



# RESTORE ARCHIVED ITEM

def restore_item(con, item_id):
    cur = con.cursor()

    item = get_item(con, item_id)

    if item is None:
        raise ItemNotFound("Item was not found.")

    try:
        cur.execute("""
            UPDATE libraryItems
            SET is_deleted = 0
            WHERE id = ?
        """, (item_id,))

        con.commit()

    except sqlite3.Error:
        con.rollback()
        raise    