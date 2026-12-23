from logger import logger

def query_chain(chain, user_input: str):
    try:
        result = chain.invoke({"input": user_input})
        response = {
            "response": result.get("answer", ""),
            "sources": [
                doc.metadata.get("sources", "")
                for doc in result.get("context", [])
                if hasattr(doc, "metadata")
            ]
        }
        return response
    except Exception:
        logger.warning("Error in query chain")
        raise
