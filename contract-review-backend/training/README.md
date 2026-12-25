# Reproducing Jury AI V2.1

Use a separate Python 3.12 training environment from the contract-review-backend directory. The repository already includes the runtime weights. Training overwrites them. Use a separate working copy to compare revisions.

## Inputs and training

1. Save the [official CUAD v1 master CSV](https://huggingface.co/datasets/theatticusproject/cuad/resolve/a3c393f5d103fd0c516374e4fdff676c8176dcb1/CUAD_v1/master_clauses.csv) as temp/cuad.csv. The topic trainer checks the SHA-256 before parsing. Use the original bytes.
2. From [LexGLUE UNFAIR-ToS](https://huggingface.co/datasets/coastalcph/lex_glue/tree/c23fdff1a6bf74e0e1a71cb86f1e781d37da888c/unfair_tos) save each original parquet file to temp as train.parquet, validation.parquet and test.parquet. All three hashes are checked. The published splits are kept separate. Earlier splits take precedence when token-normalized sentences occur more than once.
3. Install training tools in a separate Python 3.12 environment and run the following commands.

    python -m pip install numpy==2.4.4 scikit-learn==1.5.1 pyarrow
    python -m training.train_topics
    python -m training.train_unfair

The topic classifier uses a fixed seed and groups by source contract. It excludes the first five metadata categories, ambiguous labels, short fragments and normalized duplicates across documents. Near-duplicates can still remain. See train_topics.py for grouping and topic definitions.

The second SVM screens for any of the eight marked UNFAIR-ToS categories. It uses the validation split for sigmoid calibration and selects a threshold maximizing positive-class F1 before evaluating on the test split. Unmarked examples represent absence of a tag in this dataset. They are not confirmations of safety. The service applies this sentence model to sections and adds rules, so offline sentence metrics cannot establish end-to-end accuracy. See the [pilot notes](../partner/README.md) and [attribution](../partner/NOTICE.txt).

## Check and package

Run the following from the service root with the standard backend environment. The build includes only explicit runtime files, model artifacts, fictional samples and partner documentation. The ZIP includes Python inference source and the trained weights. Keep credentials and real documents out of the example files.

```sh
uv run --isolated --python 3.12 --with-requirements requirements.lock.txt --with pytest --with httpx2 -- python -m pytest -q
python -m scripts.build_partner
```

The result is ../dist/Jury-AI-V2.1-Agensi-Evaluation.zip. Recheck the demo numbers and update partner/README.md before sharing a retrained model. Use a fresh independent evaluation set for any future performance claims.
