from persistence import store


class LearnerRecord(store.Model):
    __tablename__ = "student"

    id = store.Column(store.String, primary_key=True)
    lname = store.Column(store.String, nullable=False)
    fname = store.Column(store.String, nullable=False)
    course = store.Column(store.String, nullable=False)
    year = store.Column(store.Integer, nullable=False)
    profile_image = store.Column(store.String, nullable=True)

    def as_payload(self):
        return {
            "id": self.id,
            "lname": self.lname,
            "fname": self.fname,
            "course": self.course,
            "year": self.year,
            "profile_image": self.profile_image,
        }
