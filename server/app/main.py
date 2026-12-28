import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.database import init_db
from app.routers import bookings, flats

logger = logging.getLogger(__name__)

ALLOWED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]


def add_error_handling(app: FastAPI) -> None:
    """Make every error response look like {"error": "..."}."""

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException):
        return JSONResponse(
            {"error": exc.detail}, status_code=exc.status_code, headers=exc.headers
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        first = exc.errors()[0]
        if first["type"] == "value_error":
            # Raised by our own validator: send its message exactly as written.
            message = first["msg"].removeprefix("Value error, ")
            return JSONResponse({"error": message}, status_code=400)
        # loc looks like ("body", "phone"); the last name is the field.
        field = [part for part in first["loc"] if isinstance(part, str)][-1]
        message = first["msg"]
        if message[1:2].islower():  # leave acronyms like "JSON" alone
            message = message[0].lower() + message[1:]
        return JSONResponse({"error": f"{field}: {message}"}, status_code=400)

    # A middleware, not an Exception handler: FastAPI runs that handler outside
    # the CORS middleware, so the browser would block the 500 response.
    @app.middleware("http")
    async def catch_crashes(request: Request, call_next):
        try:
            return await call_next(request)
        except Exception:
            logger.exception("%s %s crashed", request.method, request.url.path)
            return JSONResponse({"error": "Something went wrong"}, status_code=500)


def add_cors(app: FastAPI) -> None:
    """Call after add_error_handling: the last middleware added is the outermost."""
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Shree Residency API", redirect_slashes=False, lifespan=lifespan)
add_error_handling(app)
add_cors(app)
app.include_router(flats.router)
app.include_router(bookings.router)


@app.get("/")
def health():
    return {"message": "Shree Residency API is running"}
