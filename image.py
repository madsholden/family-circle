class Image:
    def __init__(self, config):
        self.bucket = config["s3"]["bucket"]

    def generate_url(self, image_id):
        return "https://{}.s3-eu-west-1.amazonaws.com/images/{}".format(
            self.bucket, image_id
        )
