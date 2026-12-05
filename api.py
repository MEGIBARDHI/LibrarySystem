from fastapi import FastAPI,Request, HTTPException
from pydantic import BaseModel
from fastapi.responses import JSONResponse
from CustomExceptions import ItemNotFound, ItemUnavailable, LoanLimitReached
from typing import Optional
import sqlite3
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from fastapi import Depends
from repository import (
   get_item as db_get_item, get_all_items, get_all_members, get_member, return_item as db_return_item, add_book as db_add_book, add_magazine as db_add_magazine,
   borrow_item as db_borrow_item, borrowed_items, is_item_available, register_member as db_register_member, 
   delete_member as db_delete_member, delete_book as db_delete_book, delete_magazine as db_delete_magazine, get_archived_items,
    restore_item as db_restore_item)
from database import get_connection, initialize_database


DB_PATH=Path(__file__).parent / "librarySystem.db"

def get_db():
   con= get_connection(DB_PATH)
   try:
      yield con
   finally:
      con.close()   
      
app=FastAPI()
app.mount(
    "/static",
    StaticFiles(directory=Path(__file__).parent / "static"),
    name="static"
)

@app.get("/")
async def home():
    return FileResponse(
        Path(__file__).parent / "templates" / "index.html"
    )
initialize_database()



@app.exception_handler(ItemNotFound)
async def item_not_found_handler(request:Request,exc:ItemNotFound):
   return JSONResponse(
      status_code=404,
      content={"detail": str(exc)}
   )

@app.exception_handler(ItemUnavailable)
async def item_unavailable_handler(request:Request,exc:ItemUnavailable):
   return JSONResponse(
      status_code=409,
      content={"detail": str(exc)}
   )
@app.exception_handler(LoanLimitReached)
async def loan_limit_reached(request:Request,exc:LoanLimitReached):
   return JSONResponse(
      status_code=409,
      content={"detail": str(exc)}
   )


# Post--Add item

class AddBook(BaseModel):
    title: str
    author: str
    isbn: str

class AddMagazine(BaseModel):
    title: str
    issue_number: int



@app.post("/books")
async def add_book(item: AddBook, con=Depends(get_db)):
    try:
        book_id = db_add_book(
            con,
            item.title,
            item.author,
            item.isbn
        )

        return {
            "message": f"{item.title} is added successfully",
            "id": book_id
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Could not add the book."
        )

@app.post("/magazines")
async def add_magazine(item: AddMagazine, con=Depends(get_db)):
    try:
        magazine_id = db_add_magazine(
            con,
            item.title,
            item.issue_number
        )

        return {
            "message": f"{item.title} is added successfully",
            "id": magazine_id
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Could not add the magazine."
        )

# Get--List or filter items

@app.get("/items")
async def available_item(
   available: Optional[bool] = None,
   con=Depends(get_db)
):
   items=get_all_items(con)
   
   if available is None:
      return items
   
   available_items=[]
     
   for item in items:
      if item.is_available==available:
          available_items.append(item)
          
   return available_items



#  Get-- Get one item

@app.get("/items/{id}")
async def get_item(id: int,con = Depends(get_db)):
   item=db_get_item(con, id)
   if item is not None:
     return item
   raise ItemNotFound("Item not found") 

# Post--Register a member

class AddMember(BaseModel):
   name: str

@app.post("/members")
async def register_member(member: AddMember, con=Depends(get_db)):
    try:
        member_id = db_register_member(con, member.name)

        return {
            "message": f"{member.name} is registered successfully",
            "id": member_id
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Could not register member."
        )

#Get all members


@app.get("/members")
async def get_members(con=Depends(get_db)):
   return get_all_members(con)

   

# Post-- Borrow an item

@app.post("/members/{id}/borrow/{item_id}")
async def borrow_item(id:int,item_id:int, con=Depends(get_db)):
   db_borrow_item(con, id, item_id)
   return "Item borrowed successfully"


# Post-- Return an item

@app.post("/members/{id}/return/{item_id}")
async def return_item(id:int,item_id:int, con= Depends(get_db)):
   result=db_return_item(con, id, item_id)
   
   if result is not None:
      return result
   
   return "Item returned successfully"


# Get-- Show a member's loans

@app.get("/members/{id}/loans")
async def show_loans(id:int, con=Depends(get_db)):
   member=get_member(con, id)
   if member is not None:
      return member.borrowed_items
   raise ItemNotFound("Member not found")


#Get all loans


@app.get("/loans")
async def get_all_loans(con=Depends(get_db)):
   cur = con.cursor()

   cur.execute("""
      SELECT
         loans.member_id,
         members.name,
         loans.item_id,
         libraryItems.title,
         loans.borrowed_date
      FROM loans
      JOIN members ON loans.member_id = members.id
      JOIN libraryItems ON loans.item_id = libraryItems.id
      WHERE loans.returned_date IS NULL
   """)

   rows = cur.fetchall()

   return [
      {
         "member_id": row[0],
         "member_name": row[1],
         "item_id": row[2],
         "item_title": row[3],
         "borrowed_date": row[4]
      }
      for row in rows
   ]



#Delete member

@app.delete("/members/{member_id}")
async def delete_member_endpoint(
    member_id: int,
    con=Depends(get_db)
):
    try:
        db_delete_member(con, member_id)

        return {
            "message": "Member deleted successfully."
        }

    except ItemNotFound as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )

    except ItemUnavailable as e:
        raise HTTPException(
            status_code=409,
            detail=str(e)
        )
        
        
#Delete book

@app.delete("/books/{book_id}")
async def delete_book_endpoint(book_id: int, con=Depends(get_db)):
    try:
        db_delete_book(con, book_id)
        return {"message": "Book archived successfully."}

    except ItemNotFound as e:
        raise HTTPException(status_code=404, detail=str(e))

    except ItemUnavailable as e:
        raise HTTPException(status_code=409, detail=str(e))
     
     
#Delete magazine

@app.delete("/magazines/{magazine_id}")
async def delete_magazine_endpoint(magazine_id: int, con=Depends(get_db)):
    try:
        db_delete_magazine(con, magazine_id)
        return {"message": "Magazine archived successfully."}

    except ItemNotFound as e:
        raise HTTPException(status_code=404, detail=str(e))     
     
     
# Get all archived items

@app.get("/archived-items")
async def get_archived_items_endpoint(con=Depends(get_db)):
    return get_archived_items(con)     
 
 
# Restore archived item

@app.post("/items/{item_id}/restore")
async def restore_item_endpoint(
    item_id: int,
    con=Depends(get_db)
):
    try:
        db_restore_item(con, item_id)

        return {
            "message": "Item restored successfully."
        }

    except ItemNotFound as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        ) 