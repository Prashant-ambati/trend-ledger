import gzip, hashlib, subprocess, pathlib
url='https://datasets.tardis.dev/v1/deribit/incremental_book_L2/2024/01/01/BTC-PERPETUAL.csv.gz'
path=pathlib.Path('feed.csv.part')
with subprocess.Popen(["curl","-fsSL",url],stdout=subprocess.PIPE) as process, process.stdout as response, gzip.GzipFile(fileobj=response) as stream, path.open('wb') as target:
    for i,line in enumerate(stream):
        if i and int(line.split(b',',4)[3])>=1704070800000000:
            process.terminate()
            break
        target.write(line)
digest=hashlib.sha256(path.read_bytes()).hexdigest()
print(digest)
if digest != '4038af04712b70f745416889fc183fc3eb3eb687ba9ea6e607e6fad1c78aac67':
    raise ValueError('Source changed or download incomplete')
path.replace('feed.csv')
