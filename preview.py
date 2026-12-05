from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial

SimpleHTTPRequestHandler.extensions_map.update({'.mjs':'text/javascript','.js':'text/javascript'})
server=ThreadingHTTPServer(('127.0.0.1',5185),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).parent/'storefront')))
print('Preview: http://127.0.0.1:5185',flush=True)
server.serve_forever()
