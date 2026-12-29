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

## Contract exposure screen in 2.1.4

Run `python -m training.train_exposure` with the training environment above to rebuild only the exposure model. It reads the 145 risky and protective pairs in contrast.txt (family, risky clause, protective clause, separated by pipes) plus 166 routine negatives in routine.txt. All 456 examples are synthetic and were written for this project. None was professionally annotated. No test documents, legal conclusions or rule outputs are used as training inputs.

The binary linear SVM learns from normalized words, word pairs and within-word fragments. Five-fold validation holds out entire contrast families and distributes routine rows among folds. The threshold is the lowest nonnegative point with at least 88% precision on those development predictions. The development confusion matrix includes threshold selection and is not an independent benchmark. Older examples were consulted during development. Do not compare development precision to a deployment target.

Inference exports a signed margin relative to the cutoff. A positive or zero margin triggers Medium review and adds contract_exposure to ml_signals. This is not a probability. The original unfair_score stays separate and ml_confidence is null on exposure alerts. The model works on individual sentences with no rule features. The liability model and selected rules consider other sections. The [2.1.3 benchmark](../../contract-review-samples/benchmark-213/README.md) documents misses and false positives. Run `python -m scripts.evaluate_pilot` after installing the backend dependencies.

## Linked evidence in 2.1.4

The exposure and context weights here were generated with Python 3.12.10, NumPy 1.26.4, SciPy 1.17.1 and scikit-learn 1.5.1. Use these versions in a separate environment to reproduce those two models. Run `python -m training.train_context` with the verified CUAD CSV from step 1. Training removes identical normalized passages shared between contracts. A seeded split reserves 94 whole documents for diagnostics, leaving 378 training documents. This split applies to the new liability models only. The older topic classifier has its own split.

The three-way classifier learns other, capped and uncapped from 5,914 excerpts. When both labels occur the uncapped label takes precedence. The pairing SVM uses features of each passage and the vocabulary they share. It learns from 160 positive and 1,162 negative pairs. Positives combine cap-only and uncapped excerpts from one contract. Negatives combine the limit with another limit or a sample of other topics. Neither the links nor their order are expert annotations. Legal severity and employment risks are outside this training target.

Five grouped folds select the pair threshold by F1. At runtime the latest predicted cap must be within six earlier sections. The potential exception must score higher as uncapped than as a limitation and pass the pair threshold. A confident standalone uncapped prediction can also trigger review. The role and pair matrices live in [context.json](../jury_v2/model/context.json). The diagnostic split informed the choice of linking gate. It is unsuitable for independent performance claims. The [evaluation report](../../contract-review-samples/benchmark-214c/README.md) separates first attempts and replays.

## Check and package

Run the following from the service root with the standard backend environment. The build includes only explicit runtime files, model artifacts, fictional samples and partner documentation. The ZIP includes Python inference source and the trained weights. Keep credentials and real documents out of the example files.

```sh
uv run --isolated --python 3.12 --with-requirements requirements.lock.txt --with pytest --with httpx2 -- python -m pytest -q
python -m scripts.build_partner
```

The result is ../dist/Jury-AI-V2-Agensi-Evaluation.zip. Recheck the demo numbers and update partner/README.md before sharing a retrained model. Use a fresh independent evaluation set for any future performance claims.
